"""Common components used as JSX without being imported or declared.

TypeScript would catch these, but the fork has no local typecheck, and a
merge can drop an import the fork's own code still needs (e.g. Text in
ProfileHeaderStandard), which crashes at runtime.
"""
import re
import sys

from common import read, tracked_sources

NAMES = [
    'Text', 'View', 'Trans', 'Button', 'ButtonText', 'ButtonIcon', 'Pressable',
    'ScrollView', 'Image', 'Link', 'InlineLinkText', 'Admonition', 'H1', 'H2',
    'H3', 'P', 'Toggle', 'TextInput', 'FlatList', 'ActivityIndicator',
    'Loader', 'UserAvatar', 'RichText', 'Divider', 'Animated',
]


def main():
    bad = 0
    for p in tracked_sources(('.tsx',)):
        code = re.sub(r'/\*[\s\S]*?\*/|//[^\n]*', '', read(p))
        for n in NAMES:
            if not re.search(r'<' + n + r'(\s|>|/)', code):
                continue
            if re.search(r'import[^;]*?\b' + n + r'\b[^;]*?from', code):
                continue
            if re.search(r'(function|const|class|let)\s+' + n + r'\b', code):
                continue
            # destructured, e.g. function X({Text}: ...) or const {View} = ...
            if re.search(r'\{[^}]*\b' + n + r'\b[^}]*\}', code):
                continue
            print(p, n)
            bad += 1
    print('unimported JSX components:', bad)
    return bad


if __name__ == '__main__':
    sys.exit(1 if main() else 0)
