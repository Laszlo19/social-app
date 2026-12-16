"""Names imported or declared twice at the top level of a file.

Babel (used by Lingui extraction and the bundler) rejects these, so one
breaks both Extract translations and the APK build. Typical cause: a
feature cherry-picked earlier arriving again through a full upstream merge.
Usage: python dup_declarations.py [files...]  (default: all of src/)
"""
import re
import sys
from collections import Counter

from common import imported_names, read, tracked_sources

TOP_LEVEL = re.compile(
    r'^(?:export\s+)?(?:default\s+)?(?:async\s+)?'
    r'(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)',
    re.M,
)
OVERLOAD = re.compile(
    r'^(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)'
    r'[^{;]*?\)\s*:[^{;]*?$\n(?=(?:export\s+)?(?:async\s+)?function\s+\1\b)',
    re.M,
)


def main(paths):
    bad = 0
    for p in paths:
        src = read(p)
        names = imported_names(src) + TOP_LEVEL.findall(src)
        # TypeScript overloads repeat a function name legitimately.
        for name in set(OVERLOAD.findall(src)):
            names = [n for n in names if n != name] + [name]
        dups = [n for n, c in Counter(names).items() if c > 1]
        if dups:
            print(p, dups)
            bad += 1
    print('duplicate declarations:', bad)
    return bad


if __name__ == '__main__':
    sys.exit(1 if main(sys.argv[1:] or tracked_sources()) else 0)
