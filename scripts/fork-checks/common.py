"""Shared helpers for the fork merge checks. Run from the repo root."""
import re
import subprocess


def tracked_sources(exts=('.ts', '.tsx')):
    """Git-tracked files under src/ with the given extensions."""
    out = subprocess.run(
        ['git', 'ls-files', 'src'], capture_output=True, text=True, check=True
    ).stdout
    return [p for p in out.split() if p.endswith(exts)]


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


IMPORT = re.compile(r'^import\s+(?:type\s+)?([\s\S]*?)\s+from\s+[\'"]', re.M)


def imported_names(src):
    """Local names bound by every import statement in a file."""
    names = []
    for m in IMPORT.finditer(src):
        spec = m.group(1)
        default = re.match(r'([A-Za-z_$][\w$]*)\s*(,|$)', spec)
        if default and not spec.startswith(('{', '*')):
            names.append(default.group(1))
        star = re.search(r'\*\s+as\s+([\w$]+)', spec)
        if star:
            names.append(star.group(1))
        braces = re.search(r'\{([\s\S]*?)\}', spec)
        if braces:
            for part in braces.group(1).split(','):
                part = re.sub(r'^\s*type\s+', '', part.strip())
                if part:
                    names.append(part.split(' as ')[-1].strip())
    return names
