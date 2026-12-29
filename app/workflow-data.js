/* Daybrief — shared workflow data & persistence module.
   Loaded by app/index.html (workspace demo) and app/admin.html (card admin).
   Local browser demo only: nothing here talks to Gmail, Calendar, AI, or Concur. */
(() => {
  "use strict";
  const STORE_KEY = "daybrief-demo-v1";
  const SCHEMA_VERSION = 2;

  const STAGES = [
    { key: "raw", label: "Raw Input", col: 1, colTitle: "1 INTAKE" },
    { key: "ea_brief", label: "EA + AI Brief", col: 2, colTitle: "2 EA + AI BRIEF" },
    { key: "exec_decision", label: "Exec Decision", col: 3, colTitle: "3 EXEC DECISION" },
    { key: "action_flow", label: "Action Flow", col: 4, colTitle: "4 ACTION FLOW" }
  ];
  const FLOW_NODES = [
    { id: "intake", title: "Incoming requests", meta: "Inbox, chat & notes", badge: "Intake" },
    { id: "brief", title: "EA + AI prep", meta: "Facts & options verified", badge: "Brief" },
    { id: "decision", title: "Executive decision", meta: "Founder direction & sign-off", badge: "Exec Input" },
    { id: "actions", title: "Post-decision actions", meta: "Handoffs, holds & trackers", badge: "Action Flow" },
    { id: "eod", title: "End-of-day closeout", meta: "Status & open loops", badge: "Closeout" }
  ];
  const stageMap = Object.fromEntries(STAGES.map((s) => [s.key, s]));
  const nodeIds = new Set(FLOW_NODES.map((n) => n.id));
  const STAGE_KEYS = STAGES.map((s) => s.key);
  const VIEW_WHO = { raw: "Source input", ea_brief: "EA + AI brief", exec_decision: "Executive input", action_flow: "EA action flow" };
  const LEGACY_STAGE = { raw: "raw", ai_draft: "ea_brief", human_review: "exec_decision", final: "action_flow" };
  const LEGACY_FLOW = { requests: "intake", triage: "brief", review: "decision", tasks: "actions", eod: "eod" };

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const seedItems = () => ([
    {
      id: "eod-report", cat: "REPORTING", title: "End-of-day executive digest", flowId: "eod", stage: "exec_decision",
      checklist: ["Facts and dates verified against source notes", "Executive direction captured verbatim", "Open loops logged with owners"],
      views: {
        raw: { who: "Sync notes", at: "16:50", sum: "Unstructured notes from 4 syncs.", txt: "- Deck Q3 chart missing\n- NDA follow-up with legal\n- 2 escalations closed" },
        ea_brief: { who: "EA + AI brief", at: "16:55", sum: "Facts verified; NDA date flagged.", txt: "Wins: 2 escalations closed (verified with support lead).\nBlockers: Q3 chart pending finance; Legal NDA date unconfirmed.\nOptions: send the digest now with NDA marked TBC, or hold 30 min for legal confirmation." },
        exec_decision: { who: "Executive input", at: "17:05", sum: "Confirmed Thu 15:00; send the digest.", txt: "Legal confirmed NDA due Thu 15:00.\nSend the digest with wins and blockers as written.\nKeep hedging out; flag the Q3 chart as tomorrow's first item." },
        action_flow: { who: "EA action flow", at: "17:12", sum: "Digest distributed; loops tracked.", txt: "Digest posted to the leadership channel.\nQ3 chart reminder set for finance, 09:00 tomorrow.\nNDA milestone added to the tracker (Thu 15:00).\nOpen loops logged for tomorrow's brief." }
      }
    },
    {
      id: "replies-decision", cat: "INBOX", title: "Threads needing executive direction", flowId: "intake", stage: "ea_brief",
      checklist: ["Discount floor checked against policy", "Alternate dates verified on the calendar", "Fact sheets ready for the executive's own reply"],
      views: {
        raw: { who: "Sample inbox", at: "08:45", sum: "3 threads need executive direction.", txt: "Thread A: discount request (12%)\nThread B: speaking invite, date clash\nThread C: intro to partner CEO" },
        ea_brief: { who: "EA + AI brief", at: "08:52", sum: "Policy and calendar checked; options ready.", txt: "Thread A: 12% exceeds the 8% policy floor; counter at 8% with rationale attached.\nThread B: invite clashes with board prep; next Tue 14:00 is free.\nThread C: partner CEO intro aligns with Q3 pipeline; no confidentiality conflicts found." },
        exec_decision: { who: "Executive input", at: "09:05", sum: "Directions set for all 3 threads.", txt: "A: counter at 8%, hold the floor.\nB: accept for next Tue 14:00.\nC: happy to be introduced; keep it informal." },
        action_flow: { who: "EA action flow", at: "09:20", sum: "Fact sheets ready; executive sends in own voice.", txt: "3-bullet fact sheet prepared per thread for the executive's own reply:\nA: 8% counter, policy rationale, renewal upside.\nB: next Tue 14:00 confirmed free, travel buffer noted.\nC: informal intro approved, context paragraph attached.\nNo email is drafted or sent on the executive's behalf." }
      }
    },
    {
      id: "next-week-conflicts", cat: "CALENDAR", title: "Next week's calendar clashes", flowId: "decision", stage: "exec_decision",
      checklist: ["Both new slots free for all attendees", "Executive approval captured for each move", "No external invites changed without sign-off"],
      views: {
        raw: { who: "Calendar export", at: "11:20", sum: "2 overlaps next week.", txt: "Tue 10:00 board prep vs partner call\nThu 15:00 NDA review vs 1:1" },
        ea_brief: { who: "EA + AI brief", at: "11:26", sum: "Moves proposed; availability verified.", txt: "Option 1: partner call to Tue 11:30 (all attendees free).\nOption 2: 1:1 to Thu 16:00 (NDA review keeps 15:00).\nNo external invites changed yet." },
        exec_decision: { who: "Executive input", at: "11:40", sum: "Both moves approved.", txt: "Move the partner call to Tue 11:30.\nMove the 1:1 to Thu 16:00; NDA review stays at 15:00." },
        action_flow: { who: "EA action flow", at: "11:52", sum: "Holds placed; owners notified.", txt: "Tentative holds placed for Tue 11:30 and Thu 16:00.\nOwners notified via internal chat; invites await executive confirmation.\nConflict check re-run: zero overlaps remaining." }
      }
    },
    {
      id: "board-pack-prep", cat: "BOARD", title: "Q3 board pack readiness", flowId: "brief", stage: "ea_brief",
      checklist: ["Section gaps confirmed with owners", "CFO review slot availability verified", "Confidential board material access checked"],
      views: {
        raw: { who: "Board secretary email", at: "09:30", sum: "Q3 pack due Friday; 3 sections missing.", txt: "Pack due Fri 17:00\nMissing: finance commentary, risk register update, KPI appendix\nCFO review slot unbooked" },
        ea_brief: { who: "EA + AI brief", at: "09:45", sum: "Gap list verified; draft timeline ready.", txt: "Finance commentary: CFO office confirmed input by Wed 12:00.\nRisk register: 2 new entries need legal sign-off.\nKPI appendix: numbers reconcile with the Q3 close.\nProposed timeline: Wed assemble, Thu CFO review 14:00 (slot free), Fri 12:00 final check." },
        exec_decision: { who: "Executive input", at: "Pending", sum: "Awaiting executive direction.", txt: "Decision needed: approve the timeline and the CFO review slot.\nOpen question: include the draft risk entries or wait for legal sign-off?" },
        action_flow: { who: "EA action flow", at: "Pending", sum: "Will execute after sign-off.", txt: "After approval: circulate the assembly timeline to section owners.\nBook Thu 14:00 CFO review once confirmed.\nTrack sign-offs in the board pack checklist." }
      }
    },
    {
      id: "exec-travel-itinerary", cat: "TRAVEL", title: "London–Zurich client trip logistics", flowId: "actions", stage: "action_flow",
      checklist: ["Flights and hotel within policy caps", "Executive approval captured for bookings", "Board prep buffer protected on return"],
      views: {
        raw: { who: "Trip request", at: "07:40", sum: "London–Zurich client trip, 2 days.", txt: "Client meeting Zurich, Wed 10:00\nReturn before Fri board prep\nBudget: business class per policy" },
        ea_brief: { who: "EA + AI brief", at: "07:55", sum: "Flights and policy checked.", txt: "Outbound Tue 18:10 LHR→ZRH, return Thu 16:40 (both within policy).\nHotel: 2 nights, rate under cap, 15 min from client office.\nGround transfers quoted; visa not required." },
        exec_decision: { who: "Executive input", at: "08:10", sum: "Itinerary approved as proposed.", txt: "Book the Tue/Thu flights and the hotel.\nKeep Thursday evening free for board prep.\nAdd the client dinner Wednesday if it ends by 21:00." },
        action_flow: { who: "EA action flow", at: "08:35", sum: "Bookings confirmed; itinerary shared.", txt: "Flights and hotel booked within policy caps.\nClient dinner Wed 19:00 confirmed (ends 20:45).\nItinerary PDF shared with the executive; transfers booked.\nBoard prep buffer protected on Thursday." }
      }
    },
    {
      id: "expense-concur-audit", cat: "EXPENSES", title: "Monthly travel & client expense coding", flowId: "actions", stage: "exec_decision",
      checklist: ["Cost-centre split approved by the executive", "Cap exception noted for policy review", "Receipts matched to the export line by line"],
      views: {
        raw: { who: "Expense export", at: "14:05", sum: "23 receipts, 4 uncoded.", txt: "23 receipts from the client trip\n4 missing cost-centre codes\n1 dinner over the per-head cap" },
        ea_brief: { who: "EA + AI brief", at: "14:20", sum: "Coding proposal and policy flags ready.", txt: "19 receipts coded to the client-engagement centre.\n4 need executive confirmation: split between two cost centres.\nDinner exceeds the per-head cap by £18; policy requires executive approval or a personal split." },
        exec_decision: { who: "Executive input", at: "14:35", sum: "Coding approved; cap exception noted.", txt: "Split the 4 receipts 60/40 as proposed.\nApprove the dinner exception this once; note it for the policy review." },
        action_flow: { who: "EA action flow", at: "Pending", sum: "Will file after approval.", txt: "After approval: apply cost-centre codes to all 23 receipts.\nAttach the exception note to the dinner line.\nPrepare the Concur handoff export for the executive's own submission." }
      }
    },
    {
      id: "crm-cleanup", cat: "CRM", title: "Investor & pipeline tracker cleanup", flowId: "actions", stage: "raw",
      checklist: ["Duplicate matches spot-checked (3 accounts)", "Latest owner kept on every merged row", "Executive approval captured before merge"],
      views: {
        raw: { who: "CRM export", at: "09:10", sum: "14 duplicate rows in the pipeline tracker.", txt: "14 duplicate contact rows across investor and pipeline lists\n3 enterprise accounts appear twice with different owners" },
        ea_brief: { who: "EA + AI brief", at: "Pending", sum: "Merge plan will follow executive direction.", txt: "Proposed next step: merge by company domain, keep the latest owner.\nSpot-check the 3 enterprise accounts before any merge." },
        exec_decision: { who: "Executive input", at: "Pending", sum: "Awaiting direction on the merge.", txt: "Decision needed: approve the domain-based merge and owner rules.\nOpen question: archive or delete the duplicate rows?" },
        action_flow: { who: "EA action flow", at: "Pending", sum: "Will execute after sign-off.", txt: "After approval: merge 14 rows by domain, keep the latest owner.\nRe-import the cleaned export and verify the 3 enterprise accounts.\nLog the change in the tracker audit note." }
      }
    },
    {
      id: "conf-shortlist", cat: "RESEARCH", title: "Conference & speaking shortlist", flowId: "brief", stage: "ea_brief",
      checklist: ["Entry deadlines confirmed on official pages", "Budget cap respected (2 events + 1 award)", "Travel clashes checked against launch plan"],
      views: {
        raw: { who: "Research brief", at: "10:05", sum: "9 events, 4 award programmes in scope.", txt: "9 industry events in scope\n4 award programmes open for entry\nBudget cap: 2 events + 1 award" },
        ea_brief: { who: "EA + AI brief", at: "10:12", sum: "Shortlist ranked; deadlines verified.", txt: "Events: Energy Infra Summit, EV Charging Expo, Ops Leaders Forum.\nAwards: EA Excellence (deadline Fri), Ops Team of the Year.\nRanking by audience fit and cost; Ops Leaders Forum clashes with launch week." },
        exec_decision: { who: "Executive input", at: "Pending", sum: "Awaiting pick of 2 events + 1 award.", txt: "Decision needed: confirm the 2 events and the award entry.\nOpen question: drop Ops Leaders Forum or send a delegate?" },
        action_flow: { who: "EA action flow", at: "Pending", sum: "Entries will follow the executive's picks.", txt: "After approval: register the 2 chosen events within the budget cap.\nPrepare the EA Excellence entry draft for executive review.\nAdd deadlines to the executive calendar as holds." }
      }
    },
    {
      id: "offsite-agenda", cat: "STAKEHOLDERS", title: "Leadership offsite agenda & pre-reads", flowId: "intake", stage: "raw",
      checklist: ["Topic proposals clustered and ranked", "Pre-read owners named and notified", "Venue hold confirmed before expiry"],
      views: {
        raw: { who: "Leadership chat", at: "15:20", sum: "Offsite agenda requests piling up.", txt: "6 leadership members proposed topics\nPre-reads requested 48h ahead\nVenue holds expire Friday" },
        ea_brief: { who: "EA + AI brief", at: "Pending", sum: "Agenda draft will follow prioritisation.", txt: "Next step: cluster the 6 topic proposals into 3 blocks.\nDraft a timed agenda with pre-read owners.\nConfirm the venue hold before Friday." },
        exec_decision: { who: "Executive input", at: "Pending", sum: "Awaiting prioritisation.", txt: "Decision needed: rank the topic blocks and name pre-read owners.\nOpen question: half-day or full-day format?" },
        action_flow: { who: "EA action flow", at: "Pending", sum: "Circulation after sign-off.", txt: "After approval: circulate the agenda and pre-reads 48h ahead.\nConfirm the venue and catering headcount.\nTrack RSVPs in the stakeholder tracker." }
      }
    },
    {
      id: "webinar-replay", cat: "COMMS", title: "Post-webinar follow-up & Q&A routing", flowId: "decision", stage: "action_flow",
      checklist: ["Replay and slides links tested", "Q&A answers fact-checked against the deck", "Follow-up kit ready for the executive's own send"],
      views: {
        raw: { who: "Webinar platform export", at: "13:05", sum: "240 registrants; replay requested.", txt: "240 registrants, 118 attended\nReplay and slides requested\n42 Q&A questions submitted" },
        ea_brief: { who: "EA + AI brief", at: "13:10", sum: "Links tested; Q&A fact-checked.", txt: "Replay link tested; slides exported to PDF.\nTop 5 Q&A answers fact-checked against the deck.\nRemaining 37 questions grouped into 3 themes for routing." },
        exec_decision: { who: "Executive input", at: "13:25", sum: "Follow-up approved; tone set.", txt: "Share the replay with all registrants, not just attendees.\nKeep the Q&A summary to the verified 5.\nRoute the themed questions to the product team." },
        action_flow: { who: "EA action flow", at: "13:40", sum: "Follow-up kit ready; executive sends.", txt: "Replay + slides + 5-answer Q&A fact sheet assembled for the executive's own follow-up send.\n37 remaining questions routed to the product team tracker.\nReminder set to check open rates in 48h.\nNo email is sent on the executive's behalf." }
      }
    }
  ]);

  const freshChecks = (items) => Object.fromEntries(items.map((i) => [i.id, i.checklist.map(() => false)]));

  const blankView = (key) => ({ who: VIEW_WHO[key], at: "", sum: "", txt: "" });

  const createBlankCard = () => ({
    id: "card-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7),
    cat: "GENERAL",
    title: "New card",
    flowId: "intake",
    stage: "raw",
    checklist: ["Facts checked against the source", "Executive direction captured", "Handoff owner confirmed"],
    views: { raw: { who: "Source input", at: "", sum: "", txt: "" }, ea_brief: blankView("ea_brief"), exec_decision: blankView("exec_decision"), action_flow: blankView("action_flow") }
  });

  const normalizeCard = (card) => {
    const c = card && typeof card === "object" ? card : {};
    const stage = stageMap[c.stage] ? c.stage : "raw";
    const views = {};
    STAGE_KEYS.forEach((key) => {
      const v = c.views && typeof c.views === "object" && c.views[key] && typeof c.views[key] === "object" ? c.views[key] : {};
      views[key] = {
        who: typeof v.who === "string" && v.who ? v.who : VIEW_WHO[key],
        at: typeof v.at === "string" ? v.at : "",
        sum: typeof v.sum === "string" ? v.sum : "",
        txt: typeof v.txt === "string" ? v.txt : ""
      };
    });
    return {
      id: typeof c.id === "string" ? c.id : "",
      cat: typeof c.cat === "string" && c.cat.trim() ? c.cat.trim() : "GENERAL",
      title: typeof c.title === "string" ? c.title : "",
      flowId: nodeIds.has(c.flowId) ? c.flowId : "intake",
      stage,
      checklist: Array.isArray(c.checklist) ? c.checklist.map((x) => String(x)) : [],
      views
    };
  };

  const validateCard = (card) => {
    const errors = [];
    if (!card || typeof card !== "object") return ["Card is not an object."];
    if (typeof card.id !== "string" || !card.id.trim()) errors.push("Card id must be a non-empty string.");
    if (typeof card.title !== "string" || !card.title.trim()) errors.push("Title is required.");
    if (typeof card.cat !== "string") errors.push("Category must be a string.");
    if (!nodeIds.has(card.flowId)) errors.push("Flow node must be one of: " + [...nodeIds].join(", ") + ".");
    if (!stageMap[card.stage]) errors.push("Stage must be one of: " + STAGE_KEYS.join(", ") + ".");
    if (!Array.isArray(card.checklist) || card.checklist.some((x) => typeof x !== "string")) errors.push("Checklist must be an array of strings.");
    if (!card.views || typeof card.views !== "object") errors.push("Views object is required.");
    else STAGE_KEYS.forEach((key) => {
      const v = card.views[key];
      if (!v || typeof v !== "object") { errors.push("Missing view for stage " + key + "."); return; }
      ["who", "at", "sum", "txt"].forEach((f) => { if (typeof v[f] !== "string") errors.push("View " + key + "." + f + " must be a string."); });
    });
    return errors;
  };

  const defaultWorkflow = () => {
    const items = seedItems();
    return { schemaVersion: SCHEMA_VERSION, items, selId: "eod-report", flowId: null, checks: freshChecks(items) };
  };

  const readStore = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch { return {}; }
  };

  const hydrateChecks = (items, saved) => {
    const checks = freshChecks(items);
    if (saved && typeof saved === "object") {
      items.forEach((i) => {
        const arr = saved[i.id];
        if (Array.isArray(arr)) arr.forEach((v, k) => { if (k < checks[i.id].length) checks[i.id][k] = v === true; });
      });
    }
    return checks;
  };

  const loadWorkflow = () => {
    const parsed = readStore();
    const wf = parsed.workflowDemo;
    if (!wf || typeof wf !== "object" || !Array.isArray(wf.items)) return defaultWorkflow();

    if (wf.schemaVersion === SCHEMA_VERSION) {
      const seen = new Set();
      const items = wf.items
        .filter((x) => x && typeof x === "object")
        .map(normalizeCard)
        .filter((c) => validateCard(c).length === 0 && !seen.has(c.id) && seen.add(c.id));
      const selId = items.some((i) => i.id === wf.selId) ? wf.selId : (items[0] ? items[0].id : null);
      const flowId = nodeIds.has(wf.flowId) ? wf.flowId : null;
      return { schemaVersion: SCHEMA_VERSION, items, selId, flowId, checks: hydrateChecks(items, wf.checks) };
    }

    /* v1 migration: map legacy stage/flow keys onto the 10 new seed cards so no card is silently lost. */
    const base = seedItems();
    const baseMap = new Map(base.map((x) => [x.id, x]));
    const migratedChecks = {};
    wf.items.forEach((x) => {
      if (!x || typeof x !== "object" || !baseMap.has(x.id)) return;
      const b = baseMap.get(x.id);
      if (LEGACY_STAGE[x.stage]) b.stage = LEGACY_STAGE[x.stage];
      else if (stageMap[x.stage]) b.stage = x.stage;
      if (LEGACY_FLOW[x.flowId]) b.flowId = LEGACY_FLOW[x.flowId];
      else if (nodeIds.has(x.flowId)) b.flowId = x.flowId;
      if (wf.checks && Array.isArray(wf.checks[x.id])) migratedChecks[x.id] = wf.checks[x.id];
    });
    const selId = baseMap.has(wf.selId) ? wf.selId : "eod-report";
    const flowId = LEGACY_FLOW[wf.flowId] || (nodeIds.has(wf.flowId) ? wf.flowId : null);
    const migrated = { schemaVersion: SCHEMA_VERSION, items: base, selId, flowId, checks: hydrateChecks(base, migratedChecks) };
    saveWorkflow(migrated);
    return migrated;
  };

  const saveWorkflow = (wf) => {
    try {
      const parsed = readStore();
      parsed.workflowDemo = { ...wf, schemaVersion: SCHEMA_VERSION };
      localStorage.setItem(STORE_KEY, JSON.stringify(parsed));
      return true;
    } catch { return false; }
  };

  const resetWorkflow = () => {
    const wf = defaultWorkflow();
    saveWorkflow(wf);
    return wf;
  };

  const exportWorkflowJSON = (wf) => JSON.stringify({ ...wf, schemaVersion: SCHEMA_VERSION }, null, 2);

  const importWorkflowJSON = (text) => {
    let data;
    try { data = JSON.parse(text); } catch { return { ok: false, error: "File is not valid JSON." }; }
    if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "Expected a JSON object with an items array." };
    if (!Array.isArray(data.items)) return { ok: false, error: "Missing items array." };
    const seen = new Set();
    for (let i = 0; i < data.items.length; i++) {
      const errors = validateCard(data.items[i]);
      if (errors.length) return { ok: false, error: "Card " + (i + 1) + ": " + errors[0] };
      if (seen.has(data.items[i].id)) return { ok: false, error: "Card " + (i + 1) + ": duplicate id " + data.items[i].id + "." };
      seen.add(data.items[i].id);
    }
    const items = data.items.map(normalizeCard);
    const selId = items.some((x) => x.id === data.selId) ? data.selId : (items[0] ? items[0].id : null);
    const flowId = nodeIds.has(data.flowId) ? data.flowId : null;
    return { ok: true, wf: { schemaVersion: SCHEMA_VERSION, items, selId, flowId, checks: hydrateChecks(items, data.checks) } };
  };

  window.DaybriefWorkflowData = {
    STORE_KEY, STAGES, FLOW_NODES, escapeHTML, seedItems, createBlankCard, validateCard,
    loadWorkflow, saveWorkflow, resetWorkflow, exportWorkflowJSON, importWorkflowJSON, freshChecks
  };
})();
