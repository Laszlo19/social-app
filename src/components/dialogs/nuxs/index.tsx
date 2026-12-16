import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

import {logger} from '#/logger'
import {STALE} from '#/state/queries'
import {Nux, useNuxs, useResetNuxs, useSaveNux} from '#/state/queries/nuxs'
import {
  usePreferencesQuery,
  type UsePreferencesQueryResponse,
} from '#/state/queries/preferences'
import {useProfileQuery} from '#/state/queries/profile'
import {type SessionAccount, useSession} from '#/state/session'
import {useOnboardingState} from '#/state/shell'
import {ActivitySubscriptionsNUX} from '#/components/dialogs/nuxs/ActivitySubscriptions'
import {BookmarksAnnouncement} from '#/components/dialogs/nuxs/BookmarksAnnouncement'
import {DraftsAnnouncement} from '#/components/dialogs/nuxs/DraftsAnnouncement'
import {
  type NuxPreview,
  setNuxTriggerHandler,
} from '#/components/dialogs/nuxs/externalTrigger'
import {FindContactsAnnouncement} from '#/components/dialogs/nuxs/FindContactsAnnouncement'
import {
  EditPostsAnnouncement,
  enabled as isEditPostsAnnouncementEnabled,
} from '#/components/dialogs/nuxs/EditPostsAnnouncement'
import {
  enabled as isGroupChatsAnnouncementEnabled,
  GroupChatsAnnouncement,
} from '#/components/dialogs/nuxs/GroupChatsAnnouncement'
import {InitialVerificationAnnouncement} from '#/components/dialogs/nuxs/InitialVerificationAnnouncement'
import {
  enabled as isInviteFriendsAnnouncementEnabled,
  InviteFriendsAnnouncement,
} from '#/components/dialogs/nuxs/InviteFriendsAnnouncement'
import {
  enabled as isIosVersionSunsetAnnouncementEnabled,
  IosVersionSunsetAnnouncement,
} from '#/components/dialogs/nuxs/IosVersionSunsetAnnouncement'
import {LiveNowBetaDialog} from '#/components/dialogs/nuxs/LiveNowBetaDialog'
import {isSnoozed, snooze, unsnooze} from '#/components/dialogs/nuxs/snoozing'
import {type EnabledCheckProps} from '#/components/dialogs/nuxs/utils'
import {useAnalytics} from '#/analytics'
import {useGeolocation} from '#/geolocation'
import {type app} from '#/lexicons'

type Context = {
  activeNux: Nux | undefined
  /**
   * Dev-only preview payload for the active NUX, set when a NUX is manually
   * triggered from Developer Options. Lets platform-gated NUXs (e.g. the
   * iOS-version sunset warning) preview every variant regardless of platform.
   * Undefined on the normal auto-show path.
   */
  activePreview: NuxPreview | undefined
  dismissActiveNux: () => void
  triggerNux: (id: Nux, preview?: NuxPreview) => void
}

const queuedNuxs: {
  id: Nux
  enabled?: (props: EnabledCheckProps) => boolean
}[] = [
  {
    id: Nux.IosVersionSunset164,
    enabled: isIosVersionSunsetAnnouncementEnabled,
  },
  {
    id: Nux.EditPostsAnnouncement,
    enabled: isEditPostsAnnouncementEnabled,
  },
  {
    id: Nux.GroupChatsAnnouncement,
    enabled: isGroupChatsAnnouncementEnabled,
  },
  {
    id: Nux.InviteFriendsAnnouncement,
    enabled: isInviteFriendsAnnouncementEnabled,
  },
]

const Context = createContext<Context>({
  activeNux: undefined,
  activePreview: undefined,
  dismissActiveNux: () => {},
  triggerNux: () => {},
})
Context.displayName = 'NuxDialogContext'

export function useNuxDialogContext() {
  return useContext(Context)
}

export function NuxDialogs() {
  const {currentAccount} = useSession()
  const {data: preferences} = usePreferencesQuery()
  const {data: profile} = useProfileQuery({
    did: currentAccount?.did,
    staleTime: STALE.INFINITY, // createdAt isn't gonna change
  })
  const onboardingActive = useOnboardingState().isActive

  const isLoading =
    onboardingActive ||
    !currentAccount ||
    !preferences ||
    !profile ||
    // Profile isn't legit ready until createdAt is a real date.
    !profile.createdAt ||
    profile.createdAt === '0001-01-01T00:00:00.000Z' // TODO: Fix this in AppView.

  if (isLoading) {
    // Still render a provider so useNuxDialogContext works in child screens.
    return <Context.Provider value={{activeNux: undefined, activePreview: undefined, dismissActiveNux: () => {}, triggerNux: () => {}}} />
  }

  return (
    <Inner
      currentAccount={currentAccount}
      currentProfile={profile}
      preferences={preferences}
    />
  )
}

function Inner({
  currentAccount,
  currentProfile,
  preferences,
}: {
  currentAccount: SessionAccount
  currentProfile: app.bsky.actor.defs.ProfileViewDetailed
  preferences: UsePreferencesQueryResponse
}) {
  const ax = useAnalytics()
  const geolocation = useGeolocation()
  const {nuxs} = useNuxs()
  const [snoozed, setSnoozed] = useState(() => {
    return isSnoozed()
  })
  const [activeNux, setActiveNux] = useState<Nux | undefined>()
  const [activePreview, setActivePreview] = useState<NuxPreview | undefined>()
  const {mutateAsync: saveNux} = useSaveNux()
  const {mutate: resetNuxs} = useResetNuxs()

  const snoozeNuxDialog = useCallback(() => {
    snooze()
    setSnoozed(true)
  }, [setSnoozed])

  const dismissActiveNux = useCallback(() => {
    if (!activeNux) return
    setActiveNux(undefined)
    setActivePreview(undefined)
  }, [activeNux, setActiveNux])

  const triggerNux = useCallback((id: Nux, preview?: NuxPreview) => {
    // Force-show the NUX regardless of snooze/gate checks. We intentionally do
    // not touch snooze state here: the render block keys off activeNux alone,
    // and unsnoozing would re-run the auto-activation effect and could override
    // the manually selected NUX.
    setActiveNux(id)
    // Dev-only variant override from Developer Options; undefined otherwise.
    setActivePreview(preview)
  }, [])

  // Bridge for screens outside the provider (e.g. Developer Options).
  useEffect(() => {
    setNuxTriggerHandler(triggerNux)
    return () => setNuxTriggerHandler(null)
  }, [triggerNux])

  useEffect(() => {
    if (!__DEV__ || typeof window === 'undefined') return
    // @ts-expect-error debug only
    window.clearNuxDialog = (id: Nux) => {
      if (!id) return
      resetNuxs([id])
      unsnooze()
    }
  }, [resetNuxs])

  useEffect(() => {
    if (snoozed) return // comment this out to test
    if (!nuxs) return

    for (const {id, enabled} of queuedNuxs) {
      const nux = nuxs.find(nux => nux.id === id)

      // check if completed first
      if (nux && nux.completed) {
        continue // comment this out to test
      }

      // then check gate (track exposure)
      if (
        enabled &&
        !enabled({
          features: ax.features,
          currentAccount,
          currentProfile,
          preferences,
          geolocation,
        })
      ) {
        continue
      }

      logger.debug(`NUX dialogs: activating '${id}' NUX`)

      // we have a winner
      setActiveNux(id)

      // immediately snooze for a day
      snoozeNuxDialog()

      // immediately update remote data (affects next reload)
      saveNux({
        id,
        completed: true,
        data: undefined,
      }).catch(e => {
        logger.error(`NUX dialogs: failed to upsert '${id}' NUX`, {
          safeMessage: e.message,
        })
      })

      break
    }
  }, [
    ax.features,
    nuxs,
    snoozed,
    snoozeNuxDialog,
    saveNux,
    currentAccount,
    currentProfile,
    preferences,
    geolocation,
  ])

  const ctx = useMemo(() => {
    return {
      activeNux,
      activePreview,
      dismissActiveNux,
      triggerNux,
    }
  }, [activeNux, activePreview, dismissActiveNux, triggerNux])

  return (
    <Context.Provider value={ctx}>
      {/*For example, activeNux === Nux.NeueTypography && <NeueTypography />*/}
      {activeNux === Nux.IosVersionSunset164 && <IosVersionSunsetAnnouncement />}
      {activeNux === Nux.DraftsAnnouncement && <DraftsAnnouncement />}
      {activeNux === Nux.BookmarksAnnouncement && <BookmarksAnnouncement />}
      {activeNux === Nux.FindContactsAnnouncement && <FindContactsAnnouncement />}
      {activeNux === Nux.ActivitySubscriptions && <ActivitySubscriptionsNUX />}
      {activeNux === Nux.InitialVerificationAnnouncement && (
        <InitialVerificationAnnouncement />
      )}
      {activeNux === Nux.LiveNowBetaDialog && <LiveNowBetaDialog />}
      {activeNux === Nux.EditPostsAnnouncement && <EditPostsAnnouncement />}
      {activeNux === Nux.GroupChatsAnnouncement && <GroupChatsAnnouncement />}
      {/*
        Mounted unconditionally: it gates the announcement on `activeNux`
        internally, so it can keep the invite-friends dialog mounted across
        the announcement's dismissal during the "Try it" handoff.
      */}
      <InviteFriendsAnnouncement />
    </Context.Provider>
  )
}
