from pathlib import Path
import unittest

APP = Path(__file__).resolve().parents[1] / "app" / "index.html"
SOURCE = APP.read_text()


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


if __name__ == "__main__":
    unittest.main()
