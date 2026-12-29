/* Daybrief workflow widget (vanilla, dependency-free).
   Shared by app/index.html (interactive) and index.html landing (showcase).
   Depends on window.DaybriefWorkflowData (workflow-data.js). */
(() => {
  "use strict";

  const W = () => window.DaybriefWorkflowData;
  const STAGE_ORDER = ["raw", "ea_brief", "exec_decision", "action_flow"];
  const SPEEDS = [0.75, 1, 1.5];
  const REDUCED = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const cssEsc = (v) => (window.CSS && CSS.escape ? CSS.escape(String(v)) : String(v).replace(/["\\]/g, "\\$&"));

  function mount(hostEl, options) {
    const D = W();
    if (!D || !hostEl) return { syncFromStorage() {}, setVisible() {}, destroy() {} };

    const opts = Object.assign({
      mode: "interactive",            // "interactive" | "showcase"
      autoPlay: undefined,
      manageUrl: "./admin.html",
      workspaceUrl: "./app/",
      onStateChange: null,
      toast: null
    }, options || {});
    if (opts.autoPlay === undefined) opts.autoPlay = opts.mode === "showcase";

    const { STAGES, FLOW_NODES, escapeHTML, seedItems, loadWorkflow, saveWorkflow, resetWorkflow, freshChecks } = D;
    const stageMap = Object.fromEntries(STAGES.map((s) => [s.key, s]));
    const stageIndex = Object.fromEntries(STAGES.map((s, i) => [s.key, i]));
    const nodeById = Object.fromEntries(FLOW_NODES.map((n) => [n.id, n]));

    let wf = opts.mode === "showcase" ? showcaseState() : loadWorkflow();
    if (opts.mode === "interactive") safeOnStateChange();

    let speed = 1;
    let autoPlaying = false;
    let stageProgress = 0;
    let rafId = null;
    let lastTs = 0;
    let destroyed = false;
    let visible = true;
    let tourSnapshot = null; // {stages:{id:stage}, selId, flowId}
    let tourIds = [];
    let tourPos = 0;
    let inlineToastTimer = null;

    const cardEls = new Map();
    let el = {};
    const listeners = [];

    function showcaseState() {
      const items = seedItems();
      return { schemaVersion: 2, items, selId: items[0] ? items[0].id : null, flowId: null, checks: freshChecks(items) };
    }
    function safeOnStateChange() { if (typeof opts.onStateChange === "function") opts.onStateChange(wf); }
    function persist() {
      if (opts.mode === "showcase") return;
      const ok = saveWorkflow(wf);
      safeOnStateChange();
      if (!ok) notify("Browser storage is unavailable; changes may not persist.");
      render();
    }

    function visibleItems() { return wf.flowId ? wf.items.filter((i) => i.flowId === wf.flowId) : wf.items; }
    function selectedItem() {
      const vis = visibleItems();
      return vis.find((i) => i.id === wf.selId) || wf.items.find((i) => i.id === wf.selId) || wf.items[0] || null;
    }
    function ensureSelection() {
      const vis = visibleItems();
      if (!wf.items.length) { wf.selId = null; return; }
      if (wf.flowId && vis.length && !vis.some((i) => i.id === wf.selId)) wf.selId = vis[0].id;
      if (!vis.some((i) => i.id === wf.selId) && !wf.items.some((i) => i.id === wf.selId)) wf.selId = wf.items[0].id;
    }

    function notify(msg) {
      if (typeof opts.toast === "function") { opts.toast(msg); return; }
      if (!el.inlineToast) return;
      el.inlineToast.textContent = msg;
      el.inlineToast.hidden = false;
      clearTimeout(inlineToastTimer);
      inlineToastTimer = setTimeout(() => { if (el.inlineToast) { el.inlineToast.hidden = true; el.inlineToast.textContent = ""; } }, 2800);
    }

    function diffLines(prevTxt, nextTxt) {
      const A = String(prevTxt || "").split("\n");
      const B = String(nextTxt || "").split("\n");
      const m = A.length, n = B.length;
      const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      const out = [];
      let i = 0, j = 0;
      while (i < m && j < n) {
        if (A[i] === B[j]) { out.push({ t: "same", s: A[i] }); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ t: "del", s: A[i++] }); }
        else { out.push({ t: "add", s: B[j++] }); }
      }
      while (i < m) out.push({ t: "del", s: A[i++] });
      while (j < n) out.push({ t: "add", s: B[j++] });
      return out;
    }

    function copyOutput(sel) {
      const v = (sel && sel.views && (sel.views[sel.stage] || sel.views.raw)) || { txt: "" };
      const text = String(v.txt || "");
      const fallback = () => {
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          ta.style.opacity = "0";
          hostEl.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, text.length);
          const ok = document.execCommand("copy");
          hostEl.removeChild(ta);
          notify(ok ? "Output copied." : "Copy failed. Select the text manually.");
        } catch (_) {
          notify("Copy failed. Select the text manually.");
        }
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => notify("Output copied.")).catch(fallback);
      } else {
        fallback();
      }
    }

    function buildSkeleton() {
      hostEl.innerHTML = "";
      const section = document.createElement("section");
      section.className = "db-wf-section";
      section.setAttribute("aria-label", "Workflow demo");

      const manageLink = opts.mode === "showcase"
        ? `<a class="db-wf-btn" href="${escapeHTML(opts.workspaceUrl || './app/')}" data-wf="open-workspace">Open interactive demo →</a>`
        : `<a class="db-wf-btn" href="${escapeHTML(opts.manageUrl || './admin.html')}" data-wf="manage">Manage cards</a>`;
      const resetBtn = opts.mode === "interactive" ? `<button type="button" class="db-wf-btn" data-wf="reset">Reset demo</button>` : "";

      section.innerHTML = `
        <div class="db-wf-header">
          <div>
            <p class="db-wf-eyebrow">Interactive Demo</p>
            <h2 class="db-wf-title">How a day's work moves</h2>
            <div class="db-wf-disclaimer">Local sample data only — no real Gmail, Calendar, AI, or Concur integration. Nothing is sent or synced.</div>
          </div>
          <div class="db-wf-controls">
            <span class="db-wf-status-pill" data-role="status-pill" aria-live="polite"><span class="db-wf-dot" aria-hidden="true"></span><span data-role="status-text">Auto-play</span></span>
            <button type="button" class="db-wf-btn" data-wf="toggle-play" aria-pressed="false">Pause</button>
            <button type="button" class="db-wf-btn" data-wf="speed" aria-label="Playback speed">1x</button>
            <button type="button" class="db-wf-btn" data-wf="filter">Filter flow</button>
            ${manageLink}
            ${resetBtn}
          </div>
        </div>
        <div class="db-wf-grid">
          <div class="db-wf-rail" role="group" aria-label="Operations workflow">
            <div class="db-wf-rail-head">
              <h3 class="db-wf-rail-title">Operations workflow</h3>
              <span class="db-wf-running"><span class="db-wf-dot" aria-hidden="true"></span>Running</span>
            </div>
            <div class="db-wf-rail-nodes" data-role="rail-nodes">
              <div class="db-wf-rail-track" aria-hidden="true"></div>
              <div class="db-wf-rail-beam" data-role="rail-beam" aria-hidden="true"></div>
            </div>
          </div>
          <div class="db-wf-board" data-role="board"></div>
        </div>
        <div class="db-wf-inspector" data-role="inspector"></div>
        <div class="db-wf-inline-toast" data-role="inline-toast" aria-live="polite" hidden></div>
      `;

      const railNodes = section.querySelector('[data-role="rail-nodes"]');
      FLOW_NODES.forEach((n) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "db-wf-node";
        b.setAttribute("data-wf", "flow");
        b.setAttribute("data-id", n.id);
        b.setAttribute("aria-pressed", "false");
        b.innerHTML = `<strong class="db-wf-node-title">${escapeHTML(n.title)}</strong><div class="db-wf-node-meta">${escapeHTML(n.meta)}</div><span class="db-wf-pill">${escapeHTML(n.badge)}</span>`;
        railNodes.appendChild(b);
      });

      const board = section.querySelector('[data-role="board"]');
      STAGES.forEach((s) => {
        const col = document.createElement("div");
        col.className = "db-wf-col";
        col.setAttribute("data-stage", s.key);
        col.innerHTML = `<div class="db-wf-col-head"><h3 class="db-wf-col-title">${escapeHTML(s.colTitle || s.label)}</h3><span class="db-wf-col-count" data-role="col-count" data-stage="${escapeHTML(s.key)}">0</span></div><div class="db-wf-col-list" data-role="col-list" data-stage="${escapeHTML(s.key)}"></div>`;
        board.appendChild(col);
      });

      hostEl.appendChild(section);
      el = {
        section,
        statusPill: section.querySelector('[data-role="status-pill"]'),
        statusText: section.querySelector('[data-role="status-text"]'),
        playBtn: section.querySelector('[data-wf="toggle-play"]'),
        speedBtn: section.querySelector('[data-wf="speed"]'),
        filterBtn: section.querySelector('[data-wf="filter"]'),
        beam: section.querySelector('[data-role="rail-beam"]'),
        railNodes: Array.from(section.querySelectorAll('.db-wf-node')),
        board,
        colLists: Object.fromEntries(STAGES.map((s) => [s.key, section.querySelector(`.db-wf-col-list[data-stage="${s.key}"]`)])),
        colCounts: Object.fromEntries(STAGES.map((s) => [s.key, section.querySelector(`.db-wf-col-count[data-stage="${s.key}"]`)])),
        inspector: section.querySelector('[data-role="inspector"]'),
        inlineToast: section.querySelector('[data-role="inline-toast"]')
      };
    }

    function buildCardEl(card) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "db-wf-card";
      btn.setAttribute("data-wf", "card");
      btn.setAttribute("data-id", card.id);
      btn.innerHTML = `
        <div class="db-wf-card-cat" data-role="cat"></div>
        <div class="db-wf-card-title" data-role="title"></div>
        <div class="db-wf-card-state" data-role="state"></div>
        <div class="db-wf-card-work" data-role="work"><div class="db-wf-card-work-inner" data-role="work-inner"></div></div>
        <div class="db-wf-card-progress" aria-hidden="true"><div class="db-wf-card-progress-fill" data-role="progress-fill"></div></div>
      `;
      return btn;
    }

    function ensureCardEls() {
      const ids = new Set(wf.items.map((i) => i.id));
      let changed = ids.size !== cardEls.size;
      if (!changed) { for (const id of cardEls.keys()) { if (!ids.has(id)) { changed = true; break; } } }
      if (!changed) return;
      cardEls.clear();
      wf.items.forEach((card) => cardEls.set(card.id, buildCardEl(card)));
    }

    function workInnerHTML(card) {
      const st = card.stage;
      const v = card.views[st] || card.views.raw || { who: "", at: "", sum: "", txt: "" };
      if (st === "raw") {
        const lines = String(v.txt || "").split("\n").filter(Boolean).slice(0, 4).map((l) => escapeHTML(l)).join("\n");
        return `<div class="db-wf-card-state">${escapeHTML(v.who || "Source input")} · ${escapeHTML(v.at || "")}</div><div class="db-wf-work-raw">${lines || escapeHTML(v.sum || "")}</div>`;
      }
      if (st === "ea_brief") {
        const chips = (card.checklist || []).slice(0, 3).map((c, idx) => {
          const lit = (wf.checks && wf.checks[card.id] && wf.checks[card.id][idx] === true);
          return `<span class="db-wf-chip ${lit ? "db-wf-chip--lit" : ""}" data-chip-idx="${idx}">${escapeHTML(c)}</span>`;
        }).join("");
        return `<div class="db-wf-card-state">${escapeHTML(v.sum || "")}</div><div class="db-wf-work-chips">${chips}</div>`;
      }
      if (st === "exec_decision") {
        const q = String(v.txt || v.sum || "").split("\n").filter(Boolean).slice(0, 2).join(" ");
        return `<blockquote class="db-wf-work-quote"><strong>${escapeHTML(v.who || "Executive input")}</strong><div>${escapeHTML(q)}</div></blockquote>`;
      }
      const items = String(v.txt || "").split("\n").filter(Boolean).slice(0, 4);
      const doneCount = (wf.checks && wf.checks[card.id]) ? wf.checks[card.id].filter(Boolean).length : 0;
      const sel = selectedItem();
      const autoAction = autoPlaying && sel && sel.id === card.id && st === "action_flow";
      const lines = items.map((line, idx) => {
        const done = autoAction ? false : idx < Math.max(1, doneCount);
        return `<div class="db-wf-work-action ${done ? "db-wf-work-action--done" : ""}" data-action-idx="${idx}"><svg class="db-wf-work-action-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6.5" stroke="currentColor"/><path d="M5 8.2 7.1 10.2 11.2 5.8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${escapeHTML(line)}</span></div>`;
      }).join("");
      return `<div class="db-wf-work-actions">${lines || `<div class="db-wf-work-action db-wf-work-action--done"><span>${escapeHTML(v.sum || "Actions complete.")}</span></div>`}</div>`;
    }

    function updateCardContent(card) {
      const node = cardEls.get(card.id);
      if (!node) return;
      const st = stageMap[card.stage] || stageMap.raw;
      node.querySelector('[data-role="cat"]').textContent = card.cat || "";
      node.querySelector('[data-role="title"]').textContent = card.title || "";
      node.querySelector('[data-role="state"]').textContent = st.label;
      node.querySelector('[data-role="work-inner"]').innerHTML = workInnerHTML(card);
      const sel = selectedItem();
      const isSel = !!(sel && sel.id === card.id);
      node.classList.toggle("db-wf-card--selected", isSel);
      node.setAttribute("aria-pressed", isSel ? "true" : "false");
      const fill = node.querySelector('[data-role="progress-fill"]');
      const stageFrac = (STAGE_ORDER.indexOf(card.stage) + (isSel ? stageProgress : 0)) / 4;
      fill.style.transform = `scaleX(${Math.max(0, Math.min(1, stageFrac))})`;
    }

    function updateSelectedProgressOnly() {
      const sel = selectedItem();
      if (!sel) return;
      const node = cardEls.get(sel.id);
      if (!node) return;
      const fill = node.querySelector('[data-role="progress-fill"]');
      const stageFrac = (STAGE_ORDER.indexOf(sel.stage) + stageProgress) / 4;
      fill.style.transform = `scaleX(${Math.max(0, Math.min(1, stageFrac))})`;
      const chips = node.querySelectorAll('.db-wf-chip');
      if (chips.length) {
        const thresholds = [0.2, 0.45, 0.7];
        chips.forEach((chip, idx) => chip.classList.toggle('db-wf-chip--lit', stageProgress >= (thresholds[idx] || 1)));
      }
      const actions = node.querySelectorAll('.db-wf-work-action');
      if (actions.length) {
        const thresholds = [0.25, 0.5, 0.75, 0.9];
        actions.forEach((row, idx) => row.classList.toggle('db-wf-work-action--done', stageProgress >= (thresholds[idx] || 1)));
      }
      const base = STAGE_ORDER.indexOf(sel.stage) + stageProgress;
      el.beam.style.transform = `scaleY(${Math.max(0, Math.min(1, base / 4))})`;
    }

    function moveCardsWithFLIP(mutateFn) {
      const reduce = REDUCED();
      const first = new Map();
      cardEls.forEach((node, id) => {
        if (node.isConnected && !node.classList.contains("db-wf-card--hidden")) {
          first.set(id, node.getBoundingClientRect());
        }
      });
      mutateFn();
      if (reduce) return;
      const last = new Map();
      cardEls.forEach((node, id) => {
        if (node.isConnected && !node.classList.contains("db-wf-card--hidden")) {
          last.set(id, node.getBoundingClientRect());
        }
      });
      last.forEach((r2, id) => {
        const r1 = first.get(id);
        const node = cardEls.get(id);
        if (!r1 || !node) return;
        const dx = r1.left - r2.left;
        const dy = r1.top - r2.top;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
          if (typeof node._flipCancel === "function") node._flipCancel();
          return;
        }
        if (typeof node._flipCancel === "function") node._flipCancel();
        node.style.transition = "none";
        node.style.transform = `translate3d(${dx}px,${dy}px,0)`;
        node.classList.add("db-wf-card--flying");
        void node.offsetWidth;
        requestAnimationFrame(() => {
          if (!node.isConnected) return;
          node.style.transition = "transform 520ms cubic-bezier(0.22,1,0.36,1), box-shadow .25s ease";
          node.style.transform = "translate3d(0,0,0)";
          let done = false;
          const cleanup = () => {
            if (done) return;
            done = true;
            node.style.transition = "";
            node.style.transform = "";
            node.classList.remove("db-wf-card--flying");
            node.removeEventListener("transitionend", onEnd);
            clearTimeout(timer);
            if (node._flipCancel === cleanup) node._flipCancel = null;
          };
          const onEnd = (ev) => { if (ev.target === node && ev.propertyName === "transform") cleanup(); };
          const timer = setTimeout(cleanup, 580);
          node._flipCancel = cleanup;
          node.addEventListener("transitionend", onEnd);
        });
      });
    }

    function layoutCards() {
      const vis = visibleItems();
      const visibleSet = new Set(vis.map((i) => i.id));
      moveCardsWithFLIP(() => {
        const byStage = Object.fromEntries(STAGES.map((s) => [s.key, []]));
        vis.forEach((card) => {
          const s = stageMap[card.stage] || stageMap.raw;
          byStage[s.key].push(card);
        });
        STAGES.forEach((s) => {
          const list = el.colLists[s.key];
          let empty = list.querySelector('[data-role="col-empty"]');
          if (!empty) {
            empty = document.createElement("div");
            empty.className = "db-wf-empty";
            empty.setAttribute("data-role", "col-empty");
            empty.textContent = "No items in this stage.";
          }
          const want = byStage[s.key];
          want.forEach((card, idx) => {
            const node = cardEls.get(card.id);
            if (!node) return;
            const ref = list.children[idx] || null;
            if (node.parentNode !== list || ref !== node) list.insertBefore(node, ref);
            node.classList.toggle("db-wf-card--hidden", !visibleSet.has(card.id));
          });
          // remove stale card nodes not in this column
          Array.from(list.querySelectorAll(".db-wf-card")).forEach((node) => {
            const id = node.getAttribute("data-id");
            const keep = want.some((c) => c.id === id);
            if (!keep) {
              node.classList.add("db-wf-card--hidden");
              if (node.parentNode === list) list.removeChild(node);
            }
          });
          if (want.length === 0) {
            if (!empty.parentNode) list.appendChild(empty);
          } else if (empty.parentNode === list) {
            list.removeChild(empty);
          }
        });
        // hide non-visible cards that aren't placed
        wf.items.forEach((card) => {
          const node = cardEls.get(card.id);
          if (!node) return;
          if (!visibleSet.has(card.id)) node.classList.add("db-wf-card--hidden");
        });
      });
      STAGES.forEach((s) => {
        const n = vis.filter((i) => i.stage === s.key).length;
        el.colCounts[s.key].textContent = String(n);
      });
    }

    function renderRail() {
      const sel = selectedItem();
      const activeFlow = wf.flowId;
      el.railNodes.forEach((btn) => {
        const id = btn.getAttribute("data-id");
        const isActive = activeFlow === id || (!activeFlow && sel && sel.flowId === id);
        btn.classList.toggle("db-wf-node--active", !!isActive);
        btn.setAttribute("aria-pressed", isActive ? "true" : "false");
        const flowIdx = FLOW_NODES.findIndex((n) => n.id === id);
        const selFlowIdx = sel ? FLOW_NODES.findIndex((n) => n.id === sel.flowId) : -1;
        btn.classList.toggle("db-wf-node--done", sel ? (flowIdx < selFlowIdx || (flowIdx === selFlowIdx && sel.stage === "action_flow")) : false);
      });
      const base = sel ? (STAGE_ORDER.indexOf(sel.stage) + stageProgress) : 0;
      const frac = Math.max(0, Math.min(1, base / 4));
      el.beam.style.transform = `scaleY(${frac})`;
    }

    function renderStatus() {
      const running = autoPlaying && !destroyed;
      if (el.section) el.section.classList.toggle("db-wf-section--playing", !!running);
      el.statusText.textContent = running ? "Auto-play" : "Manual control";
      el.statusPill.classList.toggle("db-wf-status-pill--manual", !running);
      el.playBtn.textContent = running ? (opts.mode === "interactive" ? "Pause tour" : "Pause") : (opts.mode === "interactive" ? "Auto tour" : "Play");
      el.playBtn.setAttribute("aria-pressed", running ? "true" : "false");
      el.speedBtn.textContent = `${speed}x`;
      el.filterBtn.textContent = wf.flowId ? "Show all items" : "Filter flow";
      el.filterBtn.classList.toggle("db-wf-btn--primary", !!wf.flowId);
    }

    function renderInspector() {
      if (!el.inspector) return;
      const active = document.activeElement;
      const focusKey = (active && el.inspector.contains(active) && active.getAttribute("data-wf"))
        ? {
            wf: active.getAttribute("data-wf"),
            id: active.getAttribute("data-id"),
            stage: active.getAttribute("data-stage"),
            idx: active.getAttribute("data-idx")
          }
        : null;

      if (!wf.items.length) {
        const manage = opts.mode === "interactive"
          ? `<a class="db-wf-btn db-wf-btn--primary" href="${escapeHTML(opts.manageUrl || './admin.html')}">Manage cards</a>`
          : `<a class="db-wf-btn db-wf-btn--primary" href="${escapeHTML(opts.workspaceUrl || './app/')}">Open interactive demo →</a>`;
        el.inspector.innerHTML = `<div class="db-wf-empty-board"><strong>No workflow cards yet.</strong><span>Add cards in the local admin, or restore the default executive demo set.</span><div class="db-wf-controls">${manage}<button type="button" class="db-wf-btn" data-wf="reset">Reset demo</button></div></div>`;
        restoreFocus(focusKey);
        return;
      }

      const sel = selectedItem();
      if (!sel) { el.inspector.innerHTML = ""; return; }
      const st = stageMap[sel.stage] || stageMap.raw;
      const idx = stageIndex[sel.stage] || 0;
      const prev = idx > 0 ? (sel.views[STAGES[idx - 1].key] || null) : null;
      const v = sel.views[sel.stage] || { who: "", at: "", sum: "", txt: "" };
      const diff = prev ? diffLines(prev.txt, v.txt) : null;
      const checks = (wf.checks && Array.isArray(wf.checks[sel.id])) ? wf.checks[sel.id] : (sel.checklist || []).map(() => false);
      const verified = checks.filter(Boolean).length;
      const complete = sel.stage === "action_flow";

      const stepper = STAGES.map((s) => `<button type="button" class="db-wf-step ${sel.stage === s.key ? "db-wf-step--active" : ""}" data-wf="stage" data-id="${escapeHTML(sel.id)}" data-stage="${escapeHTML(s.key)}" aria-pressed="${sel.stage === s.key ? "true" : "false"}">${escapeHTML(s.label)}</button>`).join("");

      const diffHtml = diff ? diff.map((d) => {
        const mark = d.t === "add" ? "+ " : d.t === "del" ? "− " : "  ";
        const cls = d.t === "add" ? "db-wf-diff-add" : d.t === "del" ? "db-wf-diff-del" : "db-wf-diff-same";
        return `<div class="db-wf-diff-line ${cls}">${escapeHTML(mark + d.s)}</div>`;
      }).join("") : "";

      const checklist = (sel.checklist || []).map((item, i) => {
        const checked = checks[i] === true;
        return `<label class="db-wf-check"><input type="checkbox" data-wf="check" data-id="${escapeHTML(sel.id)}" data-idx="${i}" ${checked ? "checked" : ""}><span>${escapeHTML(item)}</span></label>`;
      }).join("");

      el.inspector.innerHTML = `
        <div class="db-wf-header">
          <div>
            <div class="db-wf-card-cat">${escapeHTML(sel.cat || "")}</div>
            <h3 class="db-wf-inspector-title">${escapeHTML(sel.title || "")}</h3>
          </div>
          <div class="db-wf-controls">
            <button type="button" class="db-wf-btn" data-wf="copy" data-id="${escapeHTML(sel.id)}">Copy output</button>
            <button type="button" class="db-wf-btn db-wf-btn--primary" data-wf="final" data-id="${escapeHTML(sel.id)}" ${complete ? 'disabled aria-disabled="true"' : ""}>${complete ? "Action Flow Complete" : "Complete Action Flow"}</button>
          </div>
        </div>
        <div class="db-wf-stepper" aria-label="Workflow stages">${stepper}</div>
        <div class="db-wf-card-state">${escapeHTML(v.who || "")} · ${escapeHTML(v.at || "")} — ${escapeHTML(v.sum || "")}</div>
        <div class="db-wf-subhead">${prev ? `Change from ${escapeHTML(STAGES[idx - 1].label)}` : "First capture — no previous stage to compare."}</div>
        ${diff ? `<div class="db-wf-diff" aria-label="Diff from previous stage">${diffHtml}</div>` : ""}
        <pre class="db-wf-preview">${escapeHTML(v.txt || "")}</pre>
        <fieldset class="db-wf-checklist">
          <legend>EA governance &amp; handoff checks <span class="db-wf-check-count">· ${verified}/${(sel.checklist || []).length} verified</span></legend>
          ${checklist}
        </fieldset>
      `;

      restoreFocus(focusKey);
    }

    function restoreFocus(focusKey) {
      if (!focusKey || !focusKey.wf) return;
      let selector = `[data-wf="${cssEsc(focusKey.wf)}"]`;
      if (focusKey.id) selector += `[data-id="${cssEsc(focusKey.id)}"]`;
      if (focusKey.stage) selector += `[data-stage="${cssEsc(focusKey.stage)}"]`;
      if (focusKey.idx != null && focusKey.idx !== "") selector += `[data-idx="${cssEsc(focusKey.idx)}"]`;
      const next = el.inspector.querySelector(selector);
      if (next && typeof next.focus === "function") next.focus();
    }

    function updateBeamOnly() {
      const sel = selectedItem();
      const base = sel ? (STAGE_ORDER.indexOf(sel.stage) + stageProgress) : 0;
      el.beam.style.transform = `scaleY(${Math.max(0, Math.min(1, base / 4))})`;
    }

    function flagshipIds() {
      const preferred = ["replies-decision", "next-week-conflicts", "board-pack-prep"];
      const existing = preferred.filter((id) => wf.items.some((i) => i.id === id));
      if (existing.length) return existing;
      return wf.items.slice(0, 3).map((i) => i.id);
    }

    function snapshotTour() {
      if (tourSnapshot) return;
      tourSnapshot = {
        selId: wf.selId,
        flowId: wf.flowId,
        stages: Object.fromEntries(wf.items.map((i) => [i.id, i.stage]))
      };
    }
    function restoreTourSnapshot() {
      if (!tourSnapshot) return;
      wf.items.forEach((i) => { if (tourSnapshot.stages[i.id]) i.stage = tourSnapshot.stages[i.id]; });
      wf.selId = tourSnapshot.selId;
      wf.flowId = tourSnapshot.flowId;
      tourSnapshot = null;
    }

    function stopAutoPlay(optsStop) {
      const restore = !(optsStop && optsStop.restore === false);
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      autoPlaying = false;
      stageProgress = 0;
      lastTs = 0;
      if (restore && opts.mode === "interactive" && tourSnapshot) {
        restoreTourSnapshot();
        render();
      } else {
        renderStatus();
        updateBeamOnly();
        const sel = selectedItem();
        if (sel) updateCardContent(sel);
      }
    }

    function advanceAutoPlay() {
      if (!tourIds.length) tourIds = flagshipIds();
      if (!tourIds.length) { stopAutoPlay(); return; }
      const currentId = tourIds[tourPos] || tourIds[0];
      const card = wf.items.find((i) => i.id === currentId);
      if (!card) { tourPos = (tourPos + 1) % tourIds.length; stageProgress = 0; return; }
      const idx = STAGE_ORDER.indexOf(card.stage);
      if (idx < STAGE_ORDER.length - 1) {
        card.stage = STAGE_ORDER[idx + 1];
        wf.selId = card.id;
        stageProgress = 0;
        render();
      } else {
        tourPos = (tourPos + 1) % tourIds.length;
        const next = wf.items.find((i) => i.id === tourIds[tourPos]);
        stageProgress = 0;
        if (next) {
          next.stage = "raw";
          wf.selId = next.id;
          render();
        } else {
          render();
        }
      }
    }

    function tickAutoPlay(ts) {
      if (!autoPlaying || destroyed || !visible) return;
      if (REDUCED()) { stopAutoPlay(); return; }
      if (!lastTs) lastTs = ts;
      const delta = ts - lastTs;
      lastTs = ts;
      const duration = 3200 / (speed || 1);
      stageProgress = Math.min(1, stageProgress + (delta / duration));
      updateSelectedProgressOnly();
      if (stageProgress >= 1) {
        advanceAutoPlay();
        if (!autoPlaying) return;
      }
      rafId = requestAnimationFrame(tickAutoPlay);
    }

    function startAutoPlay() {
      if (autoPlaying || destroyed || !visible) return;
      if (REDUCED()) { notify("Auto-play is disabled when reduced motion is preferred."); renderStatus(); return; }
      tourIds = flagshipIds();
      if (!tourIds.length) { renderStatus(); return; }
      if (opts.mode === "interactive") snapshotTour();
      const sel = selectedItem();
      const selIdx = sel ? tourIds.indexOf(sel.id) : -1;
      tourPos = selIdx >= 0 ? selIdx : 0;
      wf.selId = tourIds[tourPos];
      autoPlaying = true;
      stageProgress = 0;
      lastTs = 0;
      render();
      rafId = requestAnimationFrame(tickAutoPlay);
    }

    function pauseToManual(manualMsg) {
      if (autoPlaying) {
        stopAutoPlay({ restore: opts.mode === "interactive" });
      }
      renderStatus();
      if (manualMsg) notify(manualMsg);
    }

    function bindEvents() {
      const onClick = (e) => {
        const t = e.target.closest('[data-wf]');
        if (!t || !hostEl.contains(t)) return;
        const act = t.getAttribute('data-wf');
        if (act === 'manage' || act === 'open-workspace') return; // native links

        if (act === 'toggle-play') {
          e.preventDefault();
          if (autoPlaying) stopAutoPlay();
          else startAutoPlay();
          return;
        }
        if (act === 'speed') {
          e.preventDefault();
          const i = SPEEDS.indexOf(speed);
          speed = SPEEDS[(i + 1) % SPEEDS.length];
          renderStatus();
          return;
        }
        if (act === 'reset') {
          e.preventDefault();
          pauseToManual();
          if (opts.mode === "interactive") {
            wf = resetWorkflow();
            safeOnStateChange();
          } else {
            wf = showcaseState();
          }
          tourSnapshot = null;
          stageProgress = 0;
          ensureCardEls();
          render();
          notify(opts.mode === "interactive" ? "Demo reset to the 10 default cards." : "Demo reset.");
          return;
        }
        if (act === 'filter') {
          e.preventDefault();
          pauseToManual();
          const sel = selectedItem();
          const nextFlow = sel ? sel.flowId : null;
          wf.flowId = wf.flowId ? null : nextFlow;
          ensureSelection();
          if (opts.mode === "interactive") persist(); else render();
          return;
        }
        if (act === 'flow') {
          e.preventDefault();
          pauseToManual();
          const id = t.getAttribute('data-id');
          wf.flowId = (wf.flowId === id) ? null : id;
          if (wf.flowId) {
            const first = wf.items.find((i) => i.flowId === wf.flowId);
            if (first) wf.selId = first.id;
          }
          ensureSelection();
          if (opts.mode === "interactive") persist(); else render();
          return;
        }

        if (act === 'card' || act === 'stage' || act === 'final' || act === 'check') {
          pauseToManual();
          const selIdAttr = t.getAttribute('data-id');
          const target = (selIdAttr && wf.items.find((i) => i.id === selIdAttr)) || selectedItem();
          if (act === 'card') {
            if (target) wf.selId = target.id;
            stageProgress = 0;
            if (opts.mode === "interactive") persist(); else render();
            return;
          }
          if (!target) return;
          if (act === 'stage') {
            const stage = t.getAttribute('data-stage');
            if (stageMap[stage]) {
              target.stage = stage;
              wf.selId = target.id;
              stageProgress = 0;
            }
            if (opts.mode === "interactive") persist(); else render();
            return;
          }
          if (act === 'final') {
            target.stage = 'action_flow';
            wf.selId = target.id;
            stageProgress = 0;
            if (opts.mode === "interactive") persist(); else render();
            return;
          }
          if (act === 'check') {
            const idx = Number(t.getAttribute('data-idx'));
            if (!Array.isArray(wf.checks[target.id])) wf.checks[target.id] = (target.checklist || []).map(() => false);
            if (idx >= 0 && idx < wf.checks[target.id].length) wf.checks[target.id][idx] = !!t.checked;
            if (opts.mode === "interactive") persist(); else render();
            return;
          }
        }

        if (act === 'copy') {
          e.preventDefault();
          const sel = selectedItem();
          if (sel) copyOutput(sel);
          return;
        }
      };

      const onStorage = (e) => {
        if (opts.mode !== "interactive") return;
        if (!e || e.key !== D.STORE_KEY) return;
        syncFromStorage();
      };

      hostEl.addEventListener('click', onClick);
      listeners.push(() => hostEl.removeEventListener('click', onClick));
      if (opts.mode === "interactive") {
        window.addEventListener('storage', onStorage);
        listeners.push(() => window.removeEventListener('storage', onStorage));
      }
    }

    function render() {
      ensureSelection();
      ensureCardEls();
      wf.items.forEach(updateCardContent);
      layoutCards();
      renderRail();
      renderStatus();
      renderInspector();
    }

    function syncFromStorage() {
      if (opts.mode === "showcase") return;
      const wasPlaying = autoPlaying;
      if (wasPlaying) stopAutoPlay({ restore: false });
      wf = loadWorkflow();
      tourSnapshot = null;
      stageProgress = 0;
      ensureCardEls();
      render();
      safeOnStateChange();
      if (wasPlaying && visible && opts.autoPlay) startAutoPlay();
    }

    function setVisible(v) {
      visible = !!v;
      if (!visible) {
        if (autoPlaying) stopAutoPlay({ restore: opts.mode === "interactive" });
      } else if (opts.autoPlay && !autoPlaying) {
        startAutoPlay();
      }
    }

    function destroy() {
      destroyed = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      autoPlaying = false;
      clearTimeout(inlineToastTimer);
      listeners.forEach((fn) => { try { fn(); } catch (_) {} });
      listeners.length = 0;
      hostEl.innerHTML = "";
      cardEls.clear();
    }

    buildSkeleton();
    ensureCardEls();
    render();
    bindEvents();
    if (opts.autoPlay) startAutoPlay();

    return { syncFromStorage, setVisible, destroy };
  }

  window.DaybriefWorkflowWidget = { mount };
})();
