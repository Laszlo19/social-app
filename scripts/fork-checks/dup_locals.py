"""Names declared twice directly inside the same top-level function.

Catches the other merge leftover Babel rejects, e.g. two
`const {openComposer} = useOpenComposer()` lines in one component.
Only looks at declarations one indent level deep (2 spaces), which is
where hooks and component-level constants live.
Usage: python dup_locals.py [files...]  (default: all of src/)
"""
import re
import sys
from collections import Counter

from common import read, tracked_sources

DECL = re.compile(r'^  (?:const|let|var) (\{[^}]*\}|\[[^\]]*\]|[A-Za-z_$][\w$]*)')


def bound_names(pattern):
    if pattern[0] not in '{[':
        return [pattern]
    names = []
    for part in pattern[1:-1].split(','):
        part = part.strip().lstrip('.')
        if not part:
            continue
        # {a: b} binds b, {a = 1} binds a
        part = part.split(':')[-1].split('=')[0].strip()
        if re.fullmatch(r'[A-Za-z_$][\w$]*', part):
            names.append(part)
    return names


def main(paths):
    bad = 0
    for p in paths:
        block, start = [], 1
        for n, line in enumerate(read(p).split('\n') + ['}'], 1):
            if line.startswith('}'):
                dups = [k for k, c in Counter(block).items() if c > 1]
                if dups:
                    print(f'{p}:{start}', dups)
                    bad += 1
                block, start = [], n + 1
                continue
            m = DECL.match(line)
            if m:
                block += bound_names(m.group(1))
    print('duplicate local declarations:', bad)
    return bad


if __name__ == '__main__':
    sys.exit(1 if main(sys.argv[1:] or tracked_sources()) else 0)
