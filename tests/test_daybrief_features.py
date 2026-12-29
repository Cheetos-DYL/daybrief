from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app" / "index.html"
DATA = ROOT / "app" / "workflow-data.js"
ADMIN = ROOT / "app" / "admin.html"
SOURCE = APP.read_text()
DATA_SOURCE = DATA.read_text()
ADMIN_SOURCE = ADMIN.read_text()

class DaybriefFeaturesTests(unittest.TestCase):
    def test_workspace_navigation_tasks_and_expense_handoff_are_present(self):
        missing = [required for required in (
            'href="../"',
            'aria-label="Back to Daybrief introduction"',
            "Priority tasks",
            "Due today",
            'data-action="toggle-task"',
            'id="task-form"',
            'data-page="expenses"',
            'id="expense-form"',
            'id="receipt-file"',
            'data-action="export-concur-csv"',
            "Concur handoff",
            "indexedDB.open('daybrief-expense-receipts'",
            'not a verified Concur import file',
        ) if required not in SOURCE]
        self.assertEqual(missing, [], f"Missing workspace features: {missing}")

    def test_workflow_demo_markers_are_present(self):
        missing = [required for required in (
            'id="daybrief-workflow-demo"',
            '<script src="./workflow-data.js"></script>',
            "How a day's work moves",
            "Operations workflow",
            "Local sample data only",
            "no real Gmail, Calendar, AI, or Concur integration",
            "window.DaybriefWorkflowData",
            "loadWorkflow",
            "saveWorkflow",
            "resetWorkflow",
            'data-wf="stage"',
            'data-wf="complete"',
            'data-wf="copy"',
            'data-wf="reset"',
            'data-wf="filter"',
            "Complete Action Flow",
            "Action Flow Complete",
            'aria-disabled="true"',
            "EA governance &amp; handoff checks",
            "verified",
            "Reset demo",
            "Copy output",
            "Manage cards",
            'href="./admin.html"',
            'wfHost.hidden=state.view!==\'today\'',
            'max-width:1260px;margin:0 auto;padding:0 clamp(20px,4vw,56px) 60px',
            'padding:0 17px 40px',
            'window.addEventListener("storage"',
            "state.workflowDemo = wf",
            "defaults.workflowDemo=value.workflowDemo",
            "diffLines",
            "navigator.clipboard",
            "document.execCommand",
            "No workflow cards yet.",
        ) if required not in SOURCE]
        self.assertEqual(missing, [], f"Missing workflow demo features: {missing}")

    def test_shared_workflow_data_module_is_complete(self):
        missing = [required for required in (
            "window.DaybriefWorkflowData",
            '"daybrief-demo-v1"',
            "schemaVersion",
            "SCHEMA_VERSION = 2",
            '"raw"', '"ea_brief"', '"exec_decision"', '"action_flow"',
            '"1 INTAKE"', '"2 EA + AI BRIEF"', '"3 EXEC DECISION"', '"4 ACTION FLOW"',
            '"intake"', '"brief"', '"decision"', '"actions"', '"eod"',
            '"EA + AI brief"', '"Executive input"', '"EA action flow"',
            "seedItems", "createBlankCard", "validateCard",
            "loadWorkflow", "saveWorkflow", "resetWorkflow",
            "exportWorkflowJSON", "importWorkflowJSON",
            "LEGACY_STAGE", "LEGACY_FLOW",
            "ai_draft: \"ea_brief\"", "human_review: \"exec_decision\"", "final: \"action_flow\"",
            "requests: \"intake\"", "triage: \"brief\"", "review: \"decision\"", "tasks: \"actions\"",
            "parsed.workflowDemo",
        ) if required not in DATA_SOURCE]
        self.assertEqual(missing, [], f"Missing shared data module features: {missing}")
        card_ids = (
            "eod-report", "replies-decision", "next-week-conflicts", "board-pack-prep",
            "exec-travel-itinerary", "expense-concur-audit", "crm-cleanup", "conf-shortlist",
            "offsite-agenda", "webinar-replay",
        )
        missing_ids = [cid for cid in card_ids if f'id: "{cid}"' not in DATA_SOURCE]
        self.assertEqual(missing_ids, [], f"Missing seeded cards: {missing_ids}")
        seed_block = DATA_SOURCE.split("const seedItems = () => ([", 1)[1].split("\n  ]);", 1)[0]
        self.assertEqual(seed_block.count('checklist: ['), 10, "Expected 10 seeded cards with checklists")
        for banned in ("Final (Sample):", "in local demo"):
            self.assertNotIn(banned, DATA_SOURCE, f"Legacy clutter still present: {banned}")

    def test_admin_page_crud_and_safety_markers_are_present(self):
        missing = [required for required in (
            '<script src="./workflow-data.js"></script>',
            "Workflow Card Admin",
            "Back to Workspace",
            "Changes save to this browser's localStorage",
            "Nothing is sent or uploaded",
            "+ New card",
            "Export JSON",
            "Import JSON",
            "Reset to 10 defaults",
            'data-adm="new"', 'data-adm="export"', 'data-adm="import"', 'data-adm="reset"',
            'data-adm="select"', 'data-adm="up"', 'data-adm="down"',
            'data-adm="duplicate"', 'data-adm="delete"', 'data-adm="save"',
            'data-adm="stage-tab"',
            "createBlankCard", "validateCard", "importWorkflowJSON", "exportWorkflowJSON",
            "resetWorkflow", "saveWorkflow", "loadWorkflow",
            "escapeHTML(",
            "window.confirm(",
            "EA governance &amp; handoff checks",
            "Open in Workspace",
            "No cards yet",
            'role="tablist"', 'role="tabpanel"',
            'aria-selected=',
            "min-height:44px",
            ":focus-visible",
            'window.addEventListener(\'storage\'',
            "max-width:860px",
        ) if required not in ADMIN_SOURCE]
        self.assertEqual(missing, [], f"Missing admin page features: {missing}")
        self.assertNotIn("onclick=", ADMIN_SOURCE, "Inline event handlers are not allowed")
        self.assertNotIn("onclick=", SOURCE, "Inline event handlers are not allowed in workspace")

if __name__ == "__main__":
    unittest.main()
