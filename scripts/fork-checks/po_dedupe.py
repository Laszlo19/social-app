"""Merge duplicate entries (same msgctxt + msgid) in a .po catalog.

After resolving an en/messages.po conflict by keeping both sides, strings
present on both sides appear twice. This keeps the first entry, adds the
other entries' comment/reference lines to it, and drops the rest.
Usage: python po_dedupe.py src/locale/locales/en/messages.po
"""
import re
import sys

from common import read


def main(path):
    blocks = read(path).split('\n\n')
    seen = {}
    out = []
    merged = 0
    for b in blocks:
        mid = re.search(r'^msgid "(.*)"$', b, re.M)
        ctx = re.search(r'^msgctxt "(.*)"$', b, re.M)
        if not mid or mid.group(1) == '':
            out.append(b)
            continue
        key = (ctx.group(1) if ctx else None, mid.group(1))
        if key not in seen:
            seen[key] = len(out)
            out.append(b)
            continue
        first = out[seen[key]].split('\n')
        comments = [l for l in first if l.startswith('#')]
        body = [l for l in first if not l.startswith('#')]
        for l in b.split('\n'):
            if l.startswith('#') and l not in comments:
                comments.append(l)
        out[seen[key]] = '\n'.join(comments + body)
        merged += 1
    with open(path, 'w', encoding='utf-8', newline='') as f:
        f.write('\n\n'.join(out))
    print('merged duplicate entries:', merged)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
