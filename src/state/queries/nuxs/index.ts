import {removeNuxs, upsertNux} from '@bsky/sdk'
import {useMutation, useQueryClient} from '@tanstack/react-query'

import {type AppNux, type Nux} from '#/state/queries/nuxs/definitions'
import {parseAppNux, serializeAppNux} from '#/state/queries/nuxs/util'
import {
  preferencesQueryKey,
  usePreferencesQuery,
} from '#/state/queries/preferences'
import {usePdsClient} from '#/state/session'

export {Nux} from '#/state/queries/nuxs/definitions'

export const saveNuxMutationKey = ['saveNux'] as const

/**
 * Fork dev tool: NUXs whose record was removed with "Clear" in Developer
 * options. Until the app restarts they read as completed, so removing the
 * record doesn't make the NUX pop up in the current session.
 */
const clearedThisSession = new Set<string>()

function withClearedNuxs(nuxs: AppNux[]): AppNux[] {
  if (!clearedThisSession.size) return nuxs
  const rest = nuxs.filter(nux => !clearedThisSession.has(nux.id))
  const cleared = [...clearedThisSession].map(
    id => ({id, completed: true, data: undefined}) as AppNux,
  )
  return [...rest, ...cleared]
}

export function useNuxs():
  | {
      nuxs: AppNux[]
      status: 'ready'
    }
  | {
      nuxs: undefined
      status: 'loading' | 'error'
    } {
  const {data, isSuccess, isError} = usePreferencesQuery()
  const status = isSuccess ? 'ready' : isError ? 'error' : 'loading'

  if (status === 'ready') {
    const nuxs = data?.bskyAppState?.nuxs
      ?.map(parseAppNux)
      ?.filter(Boolean) as AppNux[]

    return {
      nuxs: withClearedNuxs(nuxs ?? []),
      status,
    }
  }

  // if (__DEV__) {
  //   const queryClient = useQueryClient()
  //   const pdsClient = usePdsClient()

  //   // @ts-expect-error
  //   window.clearNux = async (ids: string[]) => {
  //     await pdsClient.call(removeNuxs, ids)
  //     // triggers a refetch
  //     await queryClient.invalidateQueries({
  //       queryKey: preferencesQueryKey,
  //     })
  //   }
  // }

  return {
    nuxs: undefined,
    status,
  }
}

export function useNux<T extends Nux>(
  id: T,
):
  | {
      nux: Extract<AppNux, {id: T}> | undefined
      status: 'ready'
    }
  | {
      nux: undefined
      status: 'loading' | 'error'
    } {
  const {nuxs, status} = useNuxs()

  if (status === 'ready') {
    const nux = nuxs.find(nux => nux.id === id)

    if (nux) {
      return {
        nux: nux as Extract<AppNux, {id: T}>,
        status,
      }
    } else {
      return {
        nux: undefined,
        status,
      }
    }
  }

  return {
    nux: undefined,
    status,
  }
}

export function useSaveNux() {
  const queryClient = useQueryClient()
  const pdsClient = usePdsClient()

  return useMutation({
    mutationKey: saveNuxMutationKey,
    retry: 3,
    mutationFn: async (nux: AppNux) => {
      await pdsClient.call(upsertNux, serializeAppNux(nux))
      // triggers a refetch
      await queryClient.invalidateQueries({
        queryKey: preferencesQueryKey,
      })
    },
  })
}

export function useResetNuxs() {
  const queryClient = useQueryClient()
  const pdsClient = usePdsClient()

  return useMutation({
    retry: 3,
    mutationFn: async (ids: string[]) => {
      // A reset should behave normally again, even after a "Clear".
      for (const id of ids) clearedThisSession.delete(id)
      await pdsClient.call(removeNuxs, ids)
      // triggers a refetch
      await queryClient.invalidateQueries({
        queryKey: preferencesQueryKey,
      })
    },
  })
}

/**
 * Fork dev tool: removes the NUX records from the account without showing
 * them now. They come back on the next app start, like on a new device.
 */
export function useClearNuxs() {
  const queryClient = useQueryClient()
  const pdsClient = usePdsClient()

  return useMutation({
    retry: 3,
    mutationFn: async (ids: string[]) => {
      for (const id of ids) clearedThisSession.add(id)
      await pdsClient.call(removeNuxs, ids)
      await queryClient.invalidateQueries({
        queryKey: preferencesQueryKey,
      })
    },
  })
}
