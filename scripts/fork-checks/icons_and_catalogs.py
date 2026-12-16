"""Icon imports resolve, and every .po catalog is well-formed.

Upstream sometimes renames or moves icon modules; a fork file still
importing the old path only fails at build time.
"""
import glob
import os
import re
import sys

from common import read, tracked_sources

ICON_IMPORT = re.compile(
    r"import\s*\{([^}]*)\}\s*from\s*'#/components/icons/([^']+)'", re.S
)
QUOTED = re.compile(r'(?:msgstr |msgid |msgctxt )?"(?:[^"\\]|\\.)*"')


def check_icons():
    bad = 0
    for p in tracked_sources():
        for m in ICON_IMPORT.finditer(read(p)):
            mod = m.group(2)
            candidates = [
                f'src/components/icons/{mod}{e}'
                for e in ('.tsx', '.ts', '/index.tsx', '/index.ts')
            ]
            target = next((c for c in candidates if os.path.exists(c)), None)
            if not target:
                print('icon module missing', p, mod)
                bad += 1
                continue
            body = read(target)
            for name in m.group(1).split(','):
                name = name.strip().replace('type ', '').split(' as ')[0].strip()
                if name and not re.search(r'\b' + re.escape(name) + r'\b', body):
                    print('icon export missing', p, mod, name)
                    bad += 1
    return bad


def check_catalogs():
    bad = 0
    for p in sorted(glob.glob('src/locale/locales/*/messages.po')):
        t = read(p)
        if len(re.findall(r'^msgid ', t, re.M)) != len(re.findall(r'^msgstr ', t, re.M)):
            print('po msgid/msgstr count mismatch', p)
            bad += 1
        for n, line in enumerate(t.splitlines(), 1):
            if line.startswith(('<<<<<<<', '=======', '>>>>>>>')):
                print('po conflict marker', p, n)
                bad += 1
            elif line.startswith(('msgstr ', 'msgid ', 'msgctxt ', '"')) and not QUOTED.fullmatch(line):
                print('po bad line', p, n)
                bad += 1
        keys = re.findall(r'(?:^msgctxt "(.*)"\n)?^msgid "(.+)"$', t, re.M)
        dups = len(keys) - len(set(keys))
        if dups:
            print(f'po duplicate entries ({dups})', p, '- run po_dedupe.py')
            bad += 1
    return bad


def main():
    bad = check_icons() + check_catalogs()
    print('icon/catalog problems:', bad)
    return bad


if __name__ == '__main__':
    sys.exit(1 if main() else 0)
