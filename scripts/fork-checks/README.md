# Fork merge checks

Python scripts (standard library only) that catch the mistakes an upstream
merge tends to leave behind in this fork. They exist because the fork has no
local Node toolchain: without them, these problems only show up when the
**Extract translations** or **Build Android APK** workflow fails on GitHub.

Run everything from the repo root after resolving a merge, before pushing:

```powershell
python scripts/fork-checks/run_all.py
```

It prints each problem and ends with `ALL CLEAN` or a problem count (and a
non-zero exit code).

| Script | What it catches | Past incident |
| --- | --- | --- |
| `dup_declarations.py` | A name imported or declared twice at the top of a file | Edit-post imports duplicated after the 2026-12-16 merge (#82) |
| `dup_locals.py` | A name declared twice inside the same function | Duplicate `openComposer` in `PostMenuItems` (#77) |
| `unimported_jsx.py` | `<Text>`, `<View>`, `<Trans>` etc. used without an import | Missing `Text` import crashed the profile screen (#78) |
| `icons_and_catalogs.py` | Icon imports from moved/renamed modules; broken, conflicted or duplicated `.po` entries | |
| `run_all.py` | All of the above, plus: only `build-android.yml` and `extract-translations.yml` may be active workflows, and Dependabot stays disabled | Upstream workflows re-enabled by merges (#81) |
| `po_dedupe.py` | Not a check: fixes duplicates in a catalog | See below |

The two duplicate checks are both needed because Babel (used by Lingui
extraction and the bundler) rejects either kind, and a clean git merge says
nothing about them: a feature cherry-picked earlier that later arrives through
a full upstream merge can be applied twice without a conflict.

## Resolving the English catalog

When `src/locale/locales/en/messages.po` conflicts, keep both sides (delete
only the `<<<<<<<`, `=======` and `>>>>>>>` lines; taking upstream's side drops
the fork's strings), then merge the entries that now appear twice:

```powershell
python scripts/fork-checks/po_dedupe.py src/locale/locales/en/messages.po
```

The **Extract translations** workflow regenerates the catalogs afterwards.

## Limits

These are regex heuristics, not a typechecker. They miss anything subtler
than the patterns above (a wrong prop type, a renamed export used outside
icons), and `dup_locals.py` only looks one indent level deep. The GitHub
workflows remain the real check.
