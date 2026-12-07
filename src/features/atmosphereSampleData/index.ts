/*
 * Fork: a test mode for the Atmosphere tab, like the moderation inbox's. While
 * it's on, the Atmosphere hooks read the built-in sample content in
 * `fixtures.ts` instead of the AppView, and likes, recommends and
 * subscriptions are faked locally instead of written to the account's PDS.
 * Settings > Beta features > Atmosphere. See README.md before changing it.
 */
import {type Client} from '@atproto/lex'
import {useQueryClient} from '@tanstack/react-query'

import {useAppviewClient, usePdsClient, useSession} from '#/state/session'
import {app} from '#/lexicons'
import {device, useStorage} from '#/storage'
import {
  SAMPLE_CID,
  sampleApps,
  sampleExplore,
  sampleRecommendations,
  sampleRecommendationsOfKind,
  sampleRecordViews,
  sampleTimeline,
} from './fixtures'

/**
 * Query key roots of every query that reads the sample content, reset when the
 * test mode is turned on or off so nothing from the other mode lingers.
 */
const QUERY_ROOTS = [
  'useAtmosphereAppsQuery',
  'useAtmosphereExploreQuery',
  'useActivityFeedQuery',
  'useActivityListQuery',
  'useRecommendedPublicationsQuery',
]

/** Long enough to see loading states, short enough not to get in the way. */
const DELAY_MS = 300

/**
 * The AppView methods answered with sample content. Any other method goes to
 * the real AppView.
 */
type SampleParams =
  | {
      cursor?: string
      records?: {uri: string}[]
      kind?: string
      limit?: number
    }
  | undefined

const RESPONSES = new Map<unknown, (params: SampleParams) => unknown>([
  [app.bsky.unspecced.getAtmosphereApps, () => sampleApps()],
  [app.bsky.unspecced.getAtmosphereExploreTab, () => sampleExplore()],
  [
    app.bsky.unspecced.getAtmosphereRecommendedActivity,
    () => sampleRecommendations(),
  ],
  [
    app.bsky.unspecced.getAtmosphereRecommendations,
    params => sampleRecommendationsOfKind(params?.kind, params?.limit),
  ],
  [
    app.bsky.unspecced.getAtmosphereTimelineV2,
    params => sampleTimeline(params?.cursor),
  ],
  [
    app.bsky.unspecced.getAtmosphereRecordViews,
    params => sampleRecordViews(params?.records ?? []),
  ],
])

function wait(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, DELAY_MS)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(signal.reason)
    })
  })
}

/**
 * Wraps a client so that `overrides` handle the named methods and everything
 * else reaches the real client, bound to it so private fields keep working.
 */
function wrap(client: Client, overrides: Partial<Record<string, unknown>>) {
  return new Proxy(client, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && prop in overrides) {
        return overrides[prop]
      }
      const value = Reflect.get(target, prop, receiver)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
}

/** Whether the Atmosphere tab reads sample content. */
export function useAtmosphereSampleData() {
  const [enabled] = useStorage(device, ['atmosphereSampleData'])
  return !!enabled
}

/**
 * Turns the test mode on or off, and drops anything the Atmosphere tab has
 * already loaded so it reloads from the right source.
 */
export function useSetAtmosphereSampleData() {
  const queryClient = useQueryClient()
  const [, setEnabled] = useStorage(device, ['atmosphereSampleData'])
  return (enabled: boolean) => {
    setEnabled(enabled)
    void queryClient.resetQueries({
      predicate: query => QUERY_ROOTS.includes(String(query.queryKey[0])),
    })
  }
}

/**
 * Drop-in for `useAppviewClient()` in the Atmosphere hooks: the real client,
 * or one that answers the Atmosphere endpoints with sample content.
 */
export function useAtmosphereClient(): Client {
  const client = useAppviewClient()
  const enabled = useAtmosphereSampleData()
  if (!enabled) return client
  return wrap(client, {
    call: async (...args: unknown[]) => {
      const [method, params, options] = args as [
        unknown,
        SampleParams,
        {signal?: AbortSignal} | undefined,
      ]
      const respond = RESPONSES.get(method)
      if (!respond) return Reflect.apply(client.call, client, args)
      await wait(options?.signal)
      return respond(params)
    },
  })
}

let sampleRkey = 0

/**
 * Drop-in for `usePdsClient()` in `useAtmosphereLike`: the real client, or one
 * that pretends to create and delete records without touching the PDS, so the
 * sample content can be liked and unliked.
 */
export function useAtmosphereWriteClient(): Client {
  const client = usePdsClient()
  const {currentAccount} = useSession()
  const enabled = useAtmosphereSampleData()
  if (!enabled) return client
  return wrap(client, {
    create: async (schema: {$type: string}) => {
      await wait()
      return {
        uri: `at://${currentAccount?.did}/${schema.$type}/sample${++sampleRkey}`,
        cid: SAMPLE_CID,
      }
    },
    delete: async () => {
      await wait()
      return {}
    },
  })
}
