"""Run every fork merge check. Exits non-zero if any check finds a problem.

Usage (from the repo root): python scripts/fork-checks/run_all.py
"""
import os
import sys

import dup_declarations
import dup_locals
import icons_and_catalogs
import unimported_jsx
from common import tracked_sources

WORKFLOWS = {'build-android.yml', 'extract-translations.yml'}


def check_workflows():
    """Only the fork's own workflows may be active."""
    active = {
        f for f in os.listdir('.github/workflows')
        if f.endswith(('.yml', '.yaml'))
    }
    extra = sorted(active - WORKFLOWS)
    for f in extra:
        print('upstream workflow active, rename to .disabled:', f)
    if os.path.exists('.github/dependabot.yml'):
        print('dependabot.yml active, rename to .disabled')
        extra.append('dependabot.yml')
    print('active upstream workflows:', len(extra))
    return len(extra)


def main():
    bad = 0
    print('== duplicate declarations')
    bad += dup_declarations.main(tracked_sources())
    print('== duplicate local declarations')
    bad += dup_locals.main(tracked_sources())
    print('== unimported JSX components')
    bad += unimported_jsx.main()
    print('== icon imports and translation catalogs')
    bad += icons_and_catalogs.main()
    print('== workflows')
    bad += check_workflows()
    print('\nALL CLEAN' if not bad else f'\n{bad} PROBLEM(S)')
    return bad


if __name__ == '__main__':
    sys.exit(1 if main() else 0)
