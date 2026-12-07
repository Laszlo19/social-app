/*
 * Fork: sample content for the Atmosphere tab's test mode. Every response here
 * is shaped like the AppView's, so the real screens render it unchanged. See
 * README.md before editing.
 *
 * Views go through full lexicon validation in places (gallery images,
 * associated profiles), so DIDs, handles, URIs and datetimes must be valid.
 */
import {type app} from '#/lexicons'

type ProfileViewBasic = app.bsky.actor.defs.ProfileViewBasic

const NSID = {
  document: 'site.standard.document',
  recommend: 'site.standard.graph.recommend',
  subscription: 'site.standard.graph.subscription',
  publication: 'site.standard.publication',
  gallery: 'social.grain.gallery',
  favorite: 'social.grain.favorite',
  livestream: 'place.stream.livestream',
} as const

/** A cid-shaped placeholder; nothing ever resolves it. */
export const SAMPLE_CID = 'bafyreihsampledatasampledatasampledatasampledatasampledata'

/** Spread over the last few days, so relative times read naturally. */
function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

function photo(seed: string, width = 800, height = 600) {
  return `https://picsum.photos/seed/bsky-sample-${seed}/${width}/${height}`
}

/** A letter on a coloured square, like the upstream AppCard Storybook. */
function logo(letter: string, background: string, color = '#ffffff') {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${background}"/><text x="32" y="43" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" font-weight="700" fill="${color}">${letter}</text></svg>`,
  )}`
}

/** did:plc identifiers are 24 base32 characters. */
function sampleDid(name: string) {
  const body = `sample${name}`.toLowerCase().replace(/[^a-z2-7]/g, '')
  return `did:plc:${body.padEnd(24, 'a').slice(0, 24)}`
}

function person(name: string, displayName: string): ProfileViewBasic {
  return {
    $type: 'app.bsky.actor.defs#profileViewBasic',
    did: sampleDid(name) as ProfileViewBasic['did'],
    handle: `${name}.example.com` as ProfileViewBasic['handle'],
    displayName,
    avatar: photo(`avatar-${name}`, 200, 200),
  }
}

const ana = person('ana', 'Ana Popescu')
const ben = person('ben', 'Ben Carter')
const chloe = person('chloe', 'Chloé Martin')
const dev = person('dev', 'Dev Patel')
const elena = person('elena', 'Elena Ionescu')
const finn = person('finn', 'Finn O’Brien')
const grace = person('grace', 'Grace Kim')
const hugo = person('hugo', 'Hugo Weber')

const PEOPLE = [ana, ben, chloe, dev, elena, finn, grace, hugo]

function recordUri(actor: ProfileViewBasic, collection: string, rkey: string) {
  return `at://${actor.did}/${collection}/${rkey}`
}

function ref(uri: string) {
  return {$type: 'com.atproto.repo.strongRef', uri, cid: SAMPLE_CID}
}

/*
 * Publications
 */

type PublicationInput = {
  key: string
  owner: ProfileViewBasic
  title: string
  description: string
  providerId: string
  accent: string
  subscriptionCount: number
}

function publication({
  key,
  owner,
  title,
  description,
  providerId,
  accent,
  subscriptionCount,
}: PublicationInput) {
  return {
    $type: 'app.bsky.embed.external#viewArticlePublication',
    uri: `https://${key}.example.com`,
    title,
    description,
    providerId,
    logo: logo(title[0], accent),
    image: photo(`pub-${key}`, 1200, 630),
    theme: {
      background: '#ffffff',
      foreground: '#111111',
      accent,
      accentForeground: '#ffffff',
    },
    subscriptionCount,
    subscribers: PEOPLE.filter(p => p !== owner).slice(0, 3),
    associatedProfiles: [owner],
    associatedRefs: [ref(recordUri(owner, NSID.publication, key))],
    createdAt: hoursAgo(24 * 90),
    viewer: {},
  }
}

const publications = {
  field: publication({
    key: 'fieldnotes',
    owner: ana,
    title: 'Field Notes',
    description: 'Short essays on cities, trains and walking.',
    providerId: 'leaflet.pub',
    accent: '#c65300',
    subscriptionCount: 1284,
  }),
  kitchen: publication({
    key: 'smallkitchen',
    owner: chloe,
    title: 'Small Kitchen',
    description: 'Recipes for one pan and not much time.',
    providerId: 'pckt.blog',
    accent: '#2f7d4f',
    subscriptionCount: 342,
  }),
  build: publication({
    key: 'buildlog',
    owner: dev,
    title: 'Build Log',
    description: 'Notes from building things on the AT Protocol.',
    providerId: 'leaflet.pub',
    accent: '#3d5afe',
    subscriptionCount: 2210,
  }),
  quiet: publication({
    key: 'quietpages',
    owner: elena,
    title: 'Quiet Pages',
    description: 'One book, every week.',
    providerId: 'pckt.blog',
    accent: '#8e24aa',
    subscriptionCount: 87,
  }),
}

/*
 * Articles
 */

function article(
  key: string,
  author: ProfileViewBasic,
  pub: ReturnType<typeof publication>,
  title: string,
  description: string,
  {
    likeCount = 0,
    readingTime = 5,
    hours = 6,
  }: {likeCount?: number; readingTime?: number; hours?: number} = {},
) {
  return {
    $type: 'app.bsky.embed.external#viewArticle',
    uri: `${pub.uri}/${key}`,
    title,
    description,
    image: photo(`article-${key}`, 1200, 630),
    providerId: pub.providerId,
    publisher: pub,
    readingTime,
    likeCount,
    createdAt: hoursAgo(hours),
    associatedProfiles: [author],
    associatedRefs: [ref(recordUri(author, NSID.document, key))],
    viewer: {
      knownLikers: likeCount > 2 ? [ben, grace] : [],
      knownLikerCount: likeCount > 2 ? 2 : 0,
    },
  }
}

const articles = {
  trains: article(
    'night-trains',
    ana,
    publications.field,
    'The quiet comeback of night trains',
    'Why sleeping your way across Europe is suddenly popular again.',
    {likeCount: 128, readingTime: 7, hours: 3},
  ),
  benches: article(
    'benches',
    ana,
    publications.field,
    'A short history of the park bench',
    'Public seating says a lot about who a city is built for.',
    {likeCount: 41, readingTime: 4, hours: 30},
  ),
  pasta: article(
    'one-pan-pasta',
    chloe,
    publications.kitchen,
    'One-pan pasta, three ways',
    'Weeknight dinners with a single pan and twenty minutes.',
    {likeCount: 56, readingTime: 3, hours: 9},
  ),
  feeds: article(
    'custom-feeds',
    dev,
    publications.build,
    'What I learned building a custom feed',
    'Ranking, caching, and the mistakes I’d avoid next time.',
    {likeCount: 312, readingTime: 11, hours: 14},
  ),
  pds: article(
    'self-hosting-pds',
    dev,
    publications.build,
    'Self-hosting a PDS on a small server',
    'A weekend project that turned out simpler than expected.',
    {likeCount: 97, readingTime: 8, hours: 50},
  ),
  books: article(
    'winter-reading',
    elena,
    publications.quiet,
    'Five books for long winter evenings',
    'Slow novels, good company.',
    {likeCount: 23, readingTime: 6, hours: 20},
  ),
}

/*
 * Galleries
 */

function gallery(
  key: string,
  author: ProfileViewBasic,
  title: string,
  imageCount: number,
  {likeCount = 0, hours = 5}: {likeCount?: number; hours?: number} = {},
) {
  return {
    $type: 'app.bsky.embed.external#viewGallery',
    uri: `https://grain.example.com/${author.handle}/${key}`,
    title,
    description: '',
    providerId: 'grain.social',
    items: Array.from({length: imageCount}, (_, i) => ({
      $type: 'app.bsky.embed.external#viewGalleryImage',
      thumbnail: photo(`gallery-${key}-${i}`, 600, 600),
      fullsize: photo(`gallery-${key}-${i}`, 1600, 1200),
      alt: `${title}, photo ${i + 1}`,
      aspectRatio: {width: 4, height: 3},
    })),
    photoCount: imageCount,
    likeCount,
    createdAt: hoursAgo(hours),
    associatedProfiles: [author],
    associatedRefs: [ref(recordUri(author, NSID.gallery, key))],
    viewer: {
      knownLikers: likeCount > 5 ? [ana] : [],
      knownLikerCount: likeCount > 5 ? 1 : 0,
    },
  }
}

const galleries = {
  coast: gallery('coast', finn, 'A week on the west coast', 6, {
    likeCount: 74,
    hours: 2,
  }),
  market: gallery('market', grace, 'Saturday market', 3, {
    likeCount: 19,
    hours: 11,
  }),
  fog: gallery('fog', hugo, 'Morning fog', 1, {likeCount: 8, hours: 26}),
  street: gallery('street', finn, 'Street corners', 4, {
    likeCount: 33,
    hours: 40,
  }),
}

/*
 * Livestreams
 */

function livestream(
  key: string,
  streamer: ProfileViewBasic,
  title: string,
  live: boolean,
) {
  return {
    $type: 'app.bsky.embed.external#viewLivestream',
    uri: `https://stream.example.com/${streamer.handle}`,
    title,
    description: '',
    providerId: 'stream.place',
    image: photo(`live-${key}`, 1280, 720),
    active: live,
    startedAt: hoursAgo(live ? 0.5 : 26),
    ...(live ? {lastSeenAt: hoursAgo(0)} : {endedAt: hoursAgo(24)}),
    associatedProfiles: [streamer],
    associatedRefs: [ref(recordUri(streamer, NSID.livestream, key))],
  }
}

const livestreams = {
  coding: livestream('coding', dev, 'Building a feed generator, live', true),
  music: livestream('music', ben, 'Sunday piano practice', true),
  meetup: livestream('meetup', grace, 'Atmosphere meetup recap', false),
}

/*
 * Timeline (getAtmosphereTimelineV2). Two pages, so infinite scroll can be
 * tested.
 */

function activityItem(
  actor: ProfileViewBasic,
  collection: string,
  key: string,
  view: {associatedRefs: {uri: string}[]},
  hours: number,
  relatedActivity?: ProfileViewBasic[],
) {
  return {
    $type: 'app.bsky.unspecced.getAtmosphereTimelineV2#activityItem',
    ref: ref(recordUri(actor, collection, key)),
    collection,
    indexedAt: hoursAgo(hours),
    actor: actor.did,
    subject: {ref: ref(view.associatedRefs[0].uri), view},
    ...(relatedActivity && {
      relatedActivity: relatedActivity.map((related, i) => ({
        ref: ref(recordUri(related, NSID.recommend, `${key}-rel-${i}`)),
        collection: NSID.recommend,
        indexedAt: hoursAgo(hours + i + 1),
        actor: related.did,
      })),
    }),
  }
}

function subjectGroup(
  actors: ProfileViewBasic[],
  collection: string,
  key: string,
  view: {associatedRefs: {uri: string}[]},
  hours: number,
) {
  return {
    $type: 'app.bsky.unspecced.getAtmosphereTimelineV2#activitySubjectGroup',
    collection,
    indexedAt: hoursAgo(hours),
    subject: {ref: ref(view.associatedRefs[0].uri), view},
    activities: actors.map((actor, i) => ({
      ref: ref(recordUri(actor, collection, `${key}-${i}`)),
      indexedAt: hoursAgo(hours + i),
      actor: actor.did,
    })),
  }
}

/**
 * One actor doing the same thing to several records, which renders with a
 * "+# more" link to the rest.
 */
function actorGroup(
  actor: ProfileViewBasic,
  collection: string,
  key: string,
  views: {associatedRefs: {uri: string}[]}[],
  hours: number,
) {
  /*
   * Recommends and subscriptions are records of their own that point at the
   * content. Galleries and articles are the content.
   */
  const pointsAtContent =
    collection === NSID.recommend || collection === NSID.subscription
  return {
    $type: 'app.bsky.unspecced.getAtmosphereTimelineV2#activityActorGroup',
    collection,
    indexedAt: hoursAgo(hours),
    actor: actor.did,
    subjects: [{ref: ref(views[0].associatedRefs[0].uri), view: views[0]}],
    activities: views.map((view, i) => {
      const content = view.associatedRefs[0].uri
      return {
        ref: ref(
          pointsAtContent
            ? recordUri(actor, collection, `${key}-${i}`)
            : content,
        ),
        indexedAt: hoursAgo(hours + i),
        subject: content,
      }
    }),
  }
}

const TIMELINE_PAGES = [
  {
    cursor: 'sample-page-2',
    relatedViews: PEOPLE,
    feed: [
      activityItem(dev, NSID.livestream, 'coding', livestreams.coding, 0.5),
      activityItem(ben, NSID.livestream, 'music', livestreams.music, 0.8),
      activityItem(ana, NSID.document, 'night-trains', articles.trains, 3, [
        ben,
        grace,
        hugo,
      ]),
      subjectGroup(
        [ben, chloe, elena, hugo],
        NSID.recommend,
        'feeds',
        articles.feeds,
        4,
      ),
      activityItem(finn, NSID.gallery, 'coast', galleries.coast, 2),
      actorGroup(
        grace,
        NSID.subscription,
        'grace-subs',
        [publications.field, publications.build, publications.quiet],
        6,
      ),
      activityItem(chloe, NSID.document, 'one-pan-pasta', articles.pasta, 9),
      actorGroup(
        hugo,
        NSID.recommend,
        'hugo-recs',
        [articles.pds, articles.books, articles.benches, articles.trains],
        10,
      ),
      activityItem(grace, NSID.gallery, 'market', galleries.market, 11),
    ],
  },
  {
    relatedViews: PEOPLE,
    feed: [
      activityItem(elena, NSID.document, 'winter-reading', articles.books, 20),
      actorGroup(
        finn,
        NSID.gallery,
        'finn-galleries',
        [galleries.street, galleries.coast],
        24,
      ),
      activityItem(grace, NSID.livestream, 'meetup', livestreams.meetup, 26),
      activityItem(hugo, NSID.gallery, 'fog', galleries.fog, 26),
      activityItem(ana, NSID.document, 'benches', articles.benches, 30),
      subjectGroup(
        [ana, chloe],
        NSID.subscription,
        'kitchen-subs',
        publications.kitchen,
        36,
      ),
      activityItem(dev, NSID.document, 'self-hosting-pds', articles.pds, 50),
    ],
  },
]

export function sampleTimeline(cursor: string | undefined) {
  return cursor === 'sample-page-2' ? TIMELINE_PAGES[1] : TIMELINE_PAGES[0]
}

/*
 * Recommendations (getAtmosphereRecommendedActivity). `recIdStr`, `feedUri`
 * and `feedDid` are empty so feed feedback stays off and nothing about sample
 * records reaches Bluesky.
 */
export function sampleRecommendations() {
  return {
    recIdStr: '',
    feedUri: '',
    feedDid: '',
    items: [
      articles.feeds,
      galleries.market,
      publications.kitchen,
      articles.books,
      galleries.street,
      publications.build,
    ].map(view => ({view})),
  }
}

/*
 * Single-kind recommendations (getAtmosphereRecommendations), e.g. the
 * publications carousel in the Activity tab. Feedback stays off as above.
 */
export function sampleRecommendationsOfKind(
  kind: string | undefined,
  limit = 25,
) {
  const views =
    kind === 'articles'
      ? Object.values(articles)
      : kind === 'galleries'
        ? Object.values(galleries)
        : Object.values(publications)
  return {
    recIdStr: '',
    feedUri: '',
    feedDid: '',
    items: views.slice(0, limit).map(view => ({view})),
  }
}

/*
 * Apps (getAtmosphereApps), one or two per category.
 */

function appCard(
  id: string,
  title: string,
  description: string,
  category: string,
  color: string,
  followersCount: number,
) {
  return {
    id: `sample-${id}`,
    title,
    description,
    url: `https://${id}.example.com`,
    category,
    logo: logo(title[0], color),
    banner: photo(`app-${id}`, 1200, 600),
    profile: {
      $type: 'app.bsky.actor.defs#profileViewDetailed',
      did: sampleDid(`app${id}`),
      handle: `${id}.example.com`,
      displayName: title,
      avatar: logo(title[0], color),
      followersCount,
      viewer: {knownFollowers: {count: 3, followers: [ana, ben, chloe]}},
    },
  }
}

const APPS = [
  appCard(
    'inkwell',
    'Inkwell',
    'Write a blog or newsletter that lives in your account.',
    'writing',
    '#c65300',
    6662,
  ),
  appCard(
    'margins',
    'Margins',
    'Long-form writing with comments in the margins.',
    'writing',
    '#5d4037',
    812,
  ),
  appCard(
    'shutter',
    'Shutter',
    'Share photo galleries with the people you follow.',
    'photography',
    '#00897b',
    4120,
  ),
  appCard(
    'reel',
    'Reel',
    'Short videos, owned by you.',
    'video',
    '#d81b60',
    2390,
  ),
  appCard(
    'tabletop',
    'Tabletop',
    'Turn-based games with friends from Bluesky.',
    'games',
    '#6d4c41',
    530,
  ),
  appCard(
    'curate',
    'Curate',
    'Build and share custom feeds without code.',
    'feeds',
    '#3d5afe',
    9120,
  ),
  appCard(
    'circles',
    'Circles',
    'Small group spaces for close friends.',
    'social',
    '#7b1fa2',
    1480,
  ),
  appCard(
    'devtools',
    'Lexicon Lab',
    'Browse and test AT Protocol records.',
    'dev',
    '#455a64',
    3015,
  ),
  appCard(
    'waves',
    'Waves',
    'Podcasts and audio posts.',
    'audio',
    '#0277bd',
    990,
  ),
  appCard(
    'gather',
    'Gather',
    'Events and RSVPs for your communities.',
    'events',
    '#ef6c00',
    760,
  ),
  appCard(
    'linkbox',
    'Linkbox',
    'Save links and see what your network is reading.',
    'utils',
    '#2e7d32',
    1279,
  ),
  appCard(
    'scribe',
    'Scribe',
    'Book reviews and reading lists.',
    'writing',
    '#8e24aa',
    2045,
  ),
]

export function sampleApps() {
  return {apps: APPS}
}

/*
 * Explore (getAtmosphereExploreTab), which feeds the featured apps and
 * recommended publications cards in the Activity feed.
 */
export function sampleExplore() {
  return {
    articles: {
      items: Object.values(articles).map(view => ({featured: true, view})),
    },
    publications: {
      items: Object.values(publications).map(view => ({featured: true, view})),
    },
    photos: {
      items: Object.values(galleries).map(view => ({featured: true, view})),
    },
    livestreams: {
      items: Object.values(livestreams).map(view => ({featured: true, view})),
    },
    apps: APPS.slice(0, 8).map(({profile: _, banner, ...rest}) => ({
      ...rest,
      backgroundImage: banner,
      overlayColor: '#000000',
      textColor: '#ffffff',
    })),
  }
}

/*
 * Record views (getAtmosphereRecordViews), used by the "+# more" lists. Views
 * are index-aligned with the request; unknown records get no view.
 */

const VIEWS_BY_RECORD = new Map<string, unknown>()
for (const view of [
  ...Object.values(publications),
  ...Object.values(articles),
  ...Object.values(galleries),
  ...Object.values(livestreams),
]) {
  for (const {uri} of view.associatedRefs) VIEWS_BY_RECORD.set(uri, view)
}

export function sampleRecordViews(records: {uri: string}[]) {
  return {
    views: records.map(({uri}) => {
      const view = VIEWS_BY_RECORD.get(uri)
      return view ? {view} : {}
    }),
  }
}
