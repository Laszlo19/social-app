# Atmosphere sample data (fork)

A test mode for the Atmosphere tab, like the moderation inbox's. Turn it on in
**Settings → Beta features → Atmosphere → Use sample data**. The Atmosphere
tab itself also needs to be on, under **Upstream previews → Atmosphere tab**.

While it's on:

- The Activity tab, the "+# more" lists, the Apps tab and the featured
  cards show built-in sample content from `fixtures.ts`. The articles,
  publications, galleries and livestreams are made up, from made-up accounts.
- Recommend, favorite and subscribe buttons work, but only on this device.
  Nothing is written to your PDS.
- The "Welcome to the Atmosphere!" dialog opens on every like, recommend
  and subscribe, so it can be tested, and is never marked as seen. If an
  earlier real like had marked it seen, that flag is removed from the
  account's preferences, so the dialog also shows on the next real like.
- Feed feedback stays off because `recIdStr`, `feedUri` and `feedDid` are
  empty, so nothing about sample records reaches Bluesky.
- Images come from `picsum.photos`, so the device needs to be online. App
  logos are inline SVGs.

Nothing in upstream's screens changes. The swap happens one level down, in the
client the data hooks use.

## How it works

| File          | What it does                                                                 |
| ------------- | ---------------------------------------------------------------------------- |
| `index.ts`    | Hooks: `useAtmosphereClient`, `useAtmosphereWriteClient`, the on/off toggle   |
| `fixtures.ts` | Sample responses, shaped like the AppView's                                  |
| `README.md`   | This file                                                                    |

- **`useAtmosphereClient()`** replaces `useAppviewClient()` in the Atmosphere
  data hooks. When sample data is off it returns the real client unchanged.
  When it's on it returns a `Proxy` whose `call()` answers the methods in
  `RESPONSES` (after a 300 ms delay, so loading states show) and passes every
  other method to the real AppView.
- **`useAtmosphereWriteClient()`** replaces `usePdsClient()` in
  `useAtmosphereLike`. When on, `create()` returns a made-up record URI and
  `delete()` does nothing.
- **`useSetAtmosphereSampleData()`** stores the setting (device storage key
  `atmosphereSampleData`, in `src/storage/schema.ts`) and resets every query
  whose key root is in `QUERY_ROOTS`, so no real content lingers in sample mode
  and no sample content lingers after.

### Files outside this folder that were changed

These are the lines that can conflict when merging upstream:

| File                                                     | Change                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------ |
| `src/screens/Atmosphere/data/useAtmosphereAppsQuery.ts`   | `useAppviewClient()` → `useAtmosphereClient()`               |
| `src/screens/Atmosphere/data/useAtmosphereExploreQuery.ts` | `useAppviewClient()` → `useAtmosphereClient()`               |
| `src/screens/Atmosphere/ActivityTab/useActivityFeedQuery.ts` | `useAppviewClient()` → `useAtmosphereClient()`             |
| `src/screens/Atmosphere/ActivityList/useActivityListQuery.ts` | `useAppviewClient()` → `useAtmosphereClient()`            |
| `src/components/atmosphere/Likes/useAtmosphereLike.ts`    | `usePdsClient()` → `useAtmosphereWriteClient()`              |
| `src/components/atmosphere/Dialogs/AtmosphereFirstActionWelcomeDialog.tsx` | Sample-mode branch at the top of `onCreate` |
| `src/storage/schema.ts`                                   | `atmosphereSampleData?: boolean`                             |
| `src/screens/Settings/BetaFeaturesSettings.tsx`           | The "Atmosphere" section                                     |

Each swap is one import line and one call. If upstream rewrites a hook, take
their version, then redo the swap.

## Endpoints covered

| Method (`app.bsky.unspecced.*`)    | Used by                 | Fixture                   |
| ---------------------------------- | ----------------------- | ------------------------- |
| `getAtmosphereTimelineV2`          | `useActivityFeedQuery`  | `sampleTimeline(cursor)`  |
| `getAtmosphereRecommendedActivity` | `useActivityFeedQuery`  | `sampleRecommendations()` |
| `getAtmosphereRecordViews`         | `useActivityListQuery`  | `sampleRecordViews()`     |
| `getAtmosphereApps`                | `useAtmosphereAppsQuery` | `sampleApps()`           |
| `getAtmosphereExploreTab`          | `useAtmosphereExploreQuery` | `sampleExplore()`     |

The timeline has two pages (cursor `sample-page-2`) so infinite scroll can be
tested, and it includes every entry type: single activities (with and without
`relatedActivity`), subject groups and actor groups, across all four content
types (articles, publications, galleries, live and ended livestreams).

## Updating after an upstream merge

Run these after every merge that touches `src/screens/Atmosphere`,
`src/components/atmosphere` or `lexicons/app/bsky/unspecced/getAtmosphere*`:

```sh
# What changed upstream in the Atmosphere code and lexicons since the last merge
git log --oneline ORIG_HEAD..HEAD -- src/screens/Atmosphere src/components/atmosphere lexicons/app/bsky/unspecced lexicons/app/bsky/embed/external.json

# Every Atmosphere AppView call site. Each one should use useAtmosphereClient()
git grep -n "unspecced\.getAtmosphere\w*,\|unspecced\.getAtmosphere\w*\s*$" -- 'src/*.ts' 'src/*.tsx' ':!**/__tests__/**' ':!**/*.test.*'
git grep -n "useAppviewClient()\|usePdsClient()" -- src/screens/Atmosphere src/components/atmosphere
```

Then work through this list:

1. **A new Atmosphere endpoint.** If the grep finds a call to a method that's
   not in `RESPONSES`:
   - Switch that hook to `useAtmosphereClient()`.
   - Add a fixture in `fixtures.ts` and an entry in `RESPONSES` in `index.ts`.
   - Add the hook's query key root to `QUERY_ROOTS`.
   - Add a row to the tables above.
2. **A changed response shape.** Compare the lexicon in
   `lexicons/app/bsky/unspecced/<method>.json` with the fixture:
   - Add any new `required` fields. Missing ones usually crash the screen or
     hide the row.
   - For new views, check the `$type` and the required fields in
     `lexicons/app/bsky/embed/external.json` (`viewArticle`,
     `viewArticlePublication`, `viewGallery`, `viewLivestream`).
   - New timeline entry types go in `TIMELINE_PAGES`.
3. **A new write.** If `useAtmosphereLike` (or a new hook) writes records
   through the PDS client, make sure it goes through
   `useAtmosphereWriteClient()` and that the fake `create()` returns what the
   caller reads.
4. **New feedback.** Feedback must stay off. If a new response carries
   `recIdStr`, `feedUri`, `feedDid` or `feedContext`, return empty strings
   (or leave `feedContext` out) and check that the feedback hook is gated on
   them, as `useRecommendationFeedback` is.
5. **Renamed query key roots.** If a hook's key root changes, update
   `QUERY_ROOTS`, or turning sample data off won't reload that screen.

### Known upstream work to pick up on the next merge

As of 2026-12-06, upstream main is ahead of the fork:

- **`getAtmosphereRecommendations`** (#12608) is a new endpoint used by
  `src/screens/Atmosphere/ActivityTab/interstitials/useRecommendedPublicationsQuery.ts`
  for the publications carousel. After merging:
  - Switch that hook to `useAtmosphereClient()`.
  - Add `'useRecommendedPublicationsQuery'` to `QUERY_ROOTS`.
  - Add a fixture returning `{items, recIdStr: '', feedUri: '', feedDid: ''}`,
    where each item is `{view}` with a `viewArticlePublication` view. The
    request's `kind` is `articles`, `publications` or `galleries`, so return
    publications, articles or galleries to match, limited to `params.limit`.
- **`getAtmosphereRecommendedActivity`** now also requires `feedUri` and
  `feedDid`. `sampleRecommendations()` already returns them (empty).
- **Atmosphere embeds in posts** (#12603) render from the post's own embed, not
  from these endpoints, so sample data doesn't cover them.
- **Card and activity feed layout refresh** (#12596) changes rendering only;
  re-check the screens with sample data on after merging.

## Rules for fixtures

Some views are validated against the lexicons in full (gallery images,
associated profiles), and rows that fail are dropped without an error. So:

- DIDs must be valid `did:plc:` identifiers (24 characters of `a-z2-7`). Use
  `sampleDid()`.
- Handles, AT URIs and datetimes must be valid. Use `person()`,
  `recordUri()` and `hoursAgo()`.
- Every view needs `associatedRefs` whose first URI is the record's AT URI in
  the right collection. Likes, the "+# more" lists and record views all look
  records up by it.
- Views that can be liked need a `viewer` object (it can be empty).
- A gallery needs at least one image and an associated profile.
- A livestream is live when `active` is true and there's no `endedAt`.
- Use `example.com` domains and `picsum.photos` images. Don't use real
  people, accounts or publications.
