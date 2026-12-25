"""Exercise the real refresh PR shell step with isolated git/gh command doubles."""
from pathlib import Path
import os
import subprocess
import tempfile
import textwrap
import unittest

ROOT = Path(__file__).resolve().parent.parent


class RefreshWorkflowTests(unittest.TestCase):
    def run_step(self, **overrides: str) -> tuple[subprocess.CompletedProcess[str], str, str]:
        workflow = (ROOT / '.github/workflows/refresh-data.yml').read_text()
        script = textwrap.dedent(workflow[workflow.index('          if git diff'):])
        with tempfile.TemporaryDirectory() as folder:
            directory = Path(folder)
            for name, body in {
                'git': 'echo "git $*" >> "$CALLS"\nif [ "$1" = diff ]; then exit "${DIFF_EXIT:-1}"; fi\n',
                'gh': 'echo "gh $*" >> "$CALLS"\nif [ "$2" = list ]; then echo "${OPEN_COUNT:-0}"; else exit "${CREATE_EXIT:-0}"; fi\n',
            }.items():
                path = directory / name
                path.write_text('#!/bin/bash\n' + body)
                path.chmod(0o755)
            calls, summary = directory / 'calls', directory / 'summary'
            env = {**os.environ, 'PATH': str(directory) + os.pathsep + os.environ['PATH'],
                   'CALLS': str(calls), 'GITHUB_STEP_SUMMARY': str(summary),
                   'GITHUB_REPOSITORY': 'example/project', **overrides}
            result = subprocess.run(['bash', '-e', '-c', script], env=env, text=True, capture_output=True)
            return result, calls.read_text(), summary.read_text() if summary.exists() else ''

    def test_no_changes_does_not_create_branch(self) -> None:
        result, calls, _ = self.run_step(DIFF_EXIT='0')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn('checkout', calls)
        self.assertNotIn('gh pr create', calls)

    def test_open_pr_is_never_overwritten(self) -> None:
        result, calls, _ = self.run_step(OPEN_COUNT='1')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn('git push', calls)
        self.assertNotIn('gh pr create', calls)

    def test_success_pushes_review_branch_and_explains_checks(self) -> None:
        result, calls, summary = self.run_step()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn('git push -u origin data-refresh/', calls)
        self.assertIn('gh pr create', calls)
        self.assertIn('Approve its workflow runs', summary)

    def test_pr_failure_preserves_branch_and_reports_recovery(self) -> None:
        result, calls, summary = self.run_step(CREATE_EXIT='1')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('git push -u origin data-refresh/', calls)
        self.assertIn('PR creation failed', result.stdout)
        self.assertIn('Validated data is preserved', summary)
        self.assertIn('https://github.com/example/project/settings/actions', summary)


if __name__ == '__main__':
    unittest.main()
