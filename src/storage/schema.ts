import {type ID as PolicyUpdate202508} from '#/components/PolicyUpdateOverlay/updates/202508/config'
import {type SessionRecord} from '#/analytics/identifiers/session'
import {type NavItemId} from '#/features/customNav/config'
import {type Gif} from '#/features/gifPicker/types'
import {type InviteThemeKey} from '#/features/inviteFriends/themes'
import {type Geolocation} from '#/geolocation/types'

/**
 * Data that's specific to the device and does not vary based account
 */
export type Device = {
  /**
   * Formerly managed by StatSig, this is the migrated stable ID for the
   * device, used with our logging and metrics tracking.
   */
  deviceId?: string
  /** Analytics session ID with creation, native lifecycle, or web activity time. */
  analyticsSession?: SessionRecord

  fontScale: '-2' | '-1' | '0' | '1' | '2'
  fontFamily: 'system' | 'theme'
  lastNuxDialog: string | undefined

  /**
   * Geolocation config, fetched from the IP service. This previously did
   * double duty as the "status" for geolocation state, but that has since
   * moved here to the client.
   *
   * @deprecated use `mergedGeolocation` instead
   */
  geolocation?: {
    countryCode: string | undefined
    regionCode: string | undefined
    ageRestrictedGeos: {
      countryCode: string
      regionCode: string | undefined
    }[]
    ageBlockedGeos: {
      countryCode: string
      regionCode: string | undefined
    }[]
  }

  /**
   * The raw response from the geolocation service, if available. We
   * cache this here and update it lazily on session start.
   */
  geolocationServiceResponse?: Geolocation
  /**
   * The GPS-based geolocation, if the user has granted permission.
   */
  deviceGeolocation?: Geolocation
  /**
   * The merged geolocation, combining `geolocationServiceResponse` and
   * `deviceGeolocation`, with preference to `deviceGeolocation`.
   */
  mergedGeolocation?: Geolocation

  trendingBetaEnabled: boolean
  devMode: boolean
  demoMode: boolean
  activitySubscriptionsNudged?: boolean
  threadgateNudged?: boolean
  inviteFriendsFollowersPromoDismissed?: boolean
  /**
   * When the logged-out "get the app" QR card was last dismissed (ms since
   * epoch). The card stays hidden for a while after this.
   */
  appQrCardDismissedAt?: number
  /**
   * Whether `appQrCard:install` was already logged for this install, so it's
   * only sent once (Android).
   */
  appQrCardInstallLogged?: boolean
  /**
   * Whether the trending topics widget was installed the last time we checked,
   * so `trendingWidget:installed` and `trendingWidget:uninstalled` are only
   * logged when that changes.
   */
  trendingWidgetInstalled?: boolean
  pendingOTAUpdate?: {
    attemptedAt: number
    channel: string
    updateId: string
  }
  /**
   * Selected color theme for the Invite Friends QR card.
   */
  inviteFriendsThemeKey?: InviteThemeKey

  /**
   * Experimental features (see ExperimentalFeaturesSettings). When enabled,
   * gallery posts (5+ images) render the OTA "update your app" fallback
   * instead of the real gallery carousel, for testing that fallback.
   */
  experimentalGalleryFallback?: boolean

  /**
   * Experimental: the new "Find and invite friends" (QR / share-link) UI is
   * the default. When this is enabled, the "find friends" entry point reverts
   * to the legacy "Find friends from contacts" string + contacts-upload flow.
   */
  experimentalLegacyContacts?: boolean

  /**
   * Experimental: show "Open in PDSls" in the post menu, opening the raw
   * AT Protocol record on pdsls.dev for developer inspection.
   */
  experimentalPdslsLinks?: boolean

  /**
   * Experimental: when a post author has a bridged fediverse handle
   * (*.ap.brid.gy), show "Open on [instance]" in the post menu.
   */
  experimentalBridgedFedi?: boolean

  /**
   * Experimental: show the hosting PDS hostname as a badge on profile headers.
   */
  experimentalPdsBadge?: boolean

  /**
   * Experimental: show "Like as…" / "Repost as…" menu items for other
   * signed-in accounts (ephemeral agent actions).
   */
  experimentalMultiAccount?: boolean

  /**
   * Experimental: show the advanced search filter dialog (authors, mentions,
   * domains, hashtags, dates, media, replies, language) in the search screen.
   */
  experimentalAdvancedSearch?: boolean

  /**
   * Experimental/testing: inject a fake "live event" banner into the Explore
   * screen so the live-events UI can be demoed without a real remote event.
   */
  experimentalTestLiveEvent?: boolean

  /**
   * Experimental: show a "Likes" tab on other users' profiles, backed by their
   * public app.bsky.feed.like records (the standard getActorLikes endpoint is
   * gated to the authenticated user).
   */
  experimentalPublicLikes?: boolean

  /**
   * Override the AT Protocol AppView DID used as the bsky_appview proxy.
   * Leave empty to use the default (did:web:api.bsky.app). Takes effect
   * after signing out and back in.
   */
  infraAppviewDid?: string

  /**
   * Ordered list of nav-item ids shown in the mobile bottom bar. Customized
   * via Settings > Appearance > Navigation bar. Absent means "use defaults".
   * See features/customNav.
   */
  bottomBarItems?: NavItemId[]

  /**
   * Ordered list of nav-item ids shown in the desktop left sidebar. Same
   * customization screen as bottomBarItems. Absent means "use defaults".
   */
  leftNavItems?: NavItemId[]

  /**
   * Ordered list of nav-item ids exposed as Android launcher long-press
   * shortcuts. Same customization screen. Absent means "use defaults".
   */
  quickActionItems?: NavItemId[]

  /**
   * Fork feed tweaks (Settings > Following feed preferences). Hide the inline
   * "What's up?" composer prompt at the top of feeds.
   */
  hideComposerPrompt?: boolean

  /**
   * Hide the floating "scroll to top / load new posts" button on feeds.
   */
  hideLoadLatestButton?: boolean

  /**
   * Don't fall back to the Discover feed when the Following feed runs out.
   */
  noDiscoverFallback?: boolean

  /**
   * Show "Mutuals" instead of "Following" on profiles you mutually follow.
   * Settings > Appearance.
   */
  mutualsLabel?: boolean

  /**
   * Custom word for the composer's publish button (replaces "Post"). Empty/
   * absent uses the default. Settings > Appearance.
   */
  postWord?: string

  /**
   * Density display prefs read app-wide via the display-prefs context
   * (state/preferences/display-prefs). Square avatars instead of circular.
   */
  squareAvatars?: boolean

  /**
   * Replace pill-shaped buttons with rectangular ones (borderRadius ~10px).
   * Only affects shape='default' buttons; icon-only round/square buttons are
   * unaffected. Settings > Appearance.
   */
  squareButtons?: boolean

  /**
   * "Counts & metrics" prefs (calm timeline). Read via the display-prefs
   * context. Hide post engagement counts (likes/reposts/replies), profile
   * counts (followers/following/posts), and the "Follows you" label.
   */
  hidePostCounts?: boolean
  hideProfileCounts?: boolean
  hideFollowsYou?: boolean

  /**
   * How to display engagement/profile counts when not hidden.
   * - 'default': compact notation with up to 1 decimal (1.2k, 12k)
   * - 'lite': compact notation, no decimals (1k, 12k, 1M)
   * - 'exact': full standard notation (1,234 or 1,234,567)
   * Settings > Counts & metrics.
   */
  countsFormat?: 'default' | 'lite' | 'exact'

  /**
   * Accent hue override (0-359). Shifts all primary palette colors from the
   * default blue (~211°) to the chosen hue. Absence/undefined means default.
   * Settings > Appearance > Accent color.
   */
  accentHue?: number

  /**
   * Beta override: force the Japan custom logo everywhere, regardless of
   * geolocation. Settings > Beta features. Takes precedence over forceKawaiiLogo.
   */
  forceJapanLogo?: boolean

  /**
   * Beta override: force the kawaii logo everywhere, regardless of kawaii mode.
   * Settings > Beta features.
   */
  forceKawaiiLogo?: boolean

  /**
   * Fork: in-development upstream features that stay off unless turned on in
   * Settings > Beta features, keyed by feature flag. See
   * `UPSTREAM_PREVIEW_FEATURES` in `#/analytics`.
   */
  upstreamPreviewFeatures?: Partial<Record<string, boolean>>

  /**
   * Fork: the moderation inbox reads built-in sample data instead of the
   * moderation service, for testing its banners and rows. Settings > Beta
   * features. See `#/state/queries/moderation-inbox-test-data`.
   */
  modInboxTestData?: boolean

  /**
   * Fork: the account standing (and so the banner on the "Your account" tab)
   * that the moderation inbox sample data reports. Absent means 'warning'.
   * Only used while `modInboxTestData` is on.
   */
  modInboxTestAccountStatus?: 'good' | 'warning' | 'atRisk'

  /**
   * Fork: the Atmosphere tab reads built-in sample content instead of the
   * AppView, and fakes likes locally. Settings > Beta features. See
   * `#/features/atmosphereSampleData`.
   */
  atmosphereSampleData?: boolean

  /**
   * Master toggle for all Witchsky fork features. When false (or absent),
   * every Witchsky-specific UI section is hidden and the corresponding prefs
   * are treated as off. Toggling on enables all boolean features at once.
   * Settings > Experimental features.
   */
  witchskyEnabled?: boolean

  /**
   * Policy update overlays. New IDs are required for each new announcement.
   */
  policyUpdateDebugOverride?: boolean
  [PolicyUpdate202508]?: boolean
}

export type Account = {
  searchTermHistory?: string[]
  searchAccountHistory?: string[]

  /**
   * The ISO date string of when this account's birthdate was last updated on
   * this device.
   */
  birthdateLastUpdatedAt?: string

  lastSelectedHomeFeed?: string

  /**
   * Recently selected GIFs in the GIF picker. Most recent first, capped at 20.
   */
  recentGifs?: Gif[]

  /**
   * Cached from preferences (`bskyAppState.isBetaUser`) so the GrowthBook
   * `isBetaUser` attribute can be set synchronously at analytics init, before
   * beta-gated features (e.g. SearchV2Enable) are first evaluated. Written back
   * when preferences load.
   *
   * Scoped per account, since `isBetaUser` is account-specific preference data.
   * Reading it globally would let a beta account's value leak into a non-beta
   * account after a switch, until that account's preferences loaded.
   */
  isBetaUser?: boolean

  /**
   * The account's subscribed labeler DIDs, cached from preferences so the
   * `atproto-accept-labelers` header can be configured synchronously at
   * session start, before preferences load. Eventually consistent: rewritten
   * on every preferences fetch (see `saveLabelers` in
   * `#/state/session/moderation`). Until the first fetch lands there is
   * simply no cache entry and initial requests go out without per-account
   * labeler headers.
   */
  labelers?: string[]

  /**
   * Whether the share sheet last found any recent chats to show. Read when the
   * sheet opens, so an account without chats doesn't get a grid of
   * placeholders that then collapses. Unset until the sheet has loaded chats
   * once.
   */
  shareSheetHasChats?: boolean
}
