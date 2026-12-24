export type RunSubTab = 'home' | 'map' | 'record' | 'feed' | 'profile'

export type RunPrivacy = 'public' | 'followers' | 'private'

export type RunType = 'Easy' | 'Tempo' | 'Intervals' | 'Long Run' | 'Trail'

export type GpsSignalQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'lost'

export interface GpsPoint {
  lat: number
  lng: number
  timestamp: number // epoch ms
  accuracy: number // meters
  altitude?: number | null // meters
  altitudeAccuracy?: number | null // meters
  speed?: number | null // m/s
}

export interface KmSplit {
  kmIndex: number
  distanceMeters: number
  durationSeconds: number
  paceMinPerKm: number
  elevationDeltaMeters: number
}

export interface RunComment {
  id: string
  activityId: string
  authorId: string
  authorName: string
  authorUsername: string
  text: string
  createdAt: string
}

export interface RunActivity {
  id: string
  userId: string
  username: string
  avatarUrl?: string
  title: string
  description: string
  runType: RunType
  privacy: RunPrivacy
  hideStartEnd: boolean
  startedAt: string // ISO
  endedAt: string // ISO
  dateKey: string // YYYY-MM-DD
  distanceKm: number
  durationSeconds: number
  movingSeconds: number
  avgPaceMinPerKm: number
  bestPaceMinPerKm: number
  avgSpeedKmh: number
  caloriesBurned: number
  elevationGainMeters: number
  hasReliableElevation: boolean
  points: GpsPoint[]
  splits: KmSplit[]
  photos: string[] // data URLs or remote URLs
  notes: string
  kudosCount: number
  kudosUserIds: string[]
  comments: RunComment[]
  earnedPrBadges: string[]
  routeId?: string
  syncedToCloud: boolean
}

export interface RunPersonalRecords {
  fastest1kSec: number | null
  fastest5kSec: number | null
  fastest10kSec: number | null
  longestDistanceKm: number
  longestDurationSec: number
}

export interface RunRoute {
  id: string
  name: string
  description: string
  distanceKm: number
  elevationGainMeters: number
  difficulty: 'Easy' | 'Moderate' | 'Challenging'
  points: { lat: number; lng: number }[]
  verified: boolean
  createdBy: string
  isFavorite: boolean
  completedCount: number
  createdAt: string
}

export type RunGoalMetric =
  | 'daily_km'
  | 'single_run_km'
  | 'weekly_km'
  | 'monthly_km'
  | 'target_pace'

export interface RunGoal {
  id: string
  title: string
  metric: RunGoalMetric
  targetValue: number // km, or min/km for pace
  unit: 'km' | 'min/km'
  createdAt: string
}

export interface RunChallenge {
  id: string
  title: string
  description: string
  metric: 'distance_km' | 'streak_days' | 'single_run_km' | 'pace_improvement'
  targetValue: number
  startDate: string // YYYY-MM-DD
  endDate: string // YYYY-MM-DD
  visibility: 'public' | 'private'
  inviteCode?: string
  participantIds: string[]
  createdBy: string
  badgeLabel: string
}

export interface RunClub {
  id: string
  name: string
  description: string
  visibility: 'public' | 'private'
  inviteCode?: string
  memberIds: string[]
  memberNames: string[]
  createdBy: string
  challengeIds: string[]
  createdAt: string
}

export interface RunAthleteProfile {
  id: string
  username: string
  displayName: string
  bio: string
  avatarUrl?: string
  followersIds: string[]
  followingIds: string[]
  defaultPrivacy: RunPrivacy
  hideStartEndByDefault: boolean
  autoPauseEnabled: boolean
}

export interface MapTileConfig {
  providerName: string
  tileUrlTemplate: string
  attribution: string
  maxZoom: number
}

export interface RunDraftState {
  id: string
  startedAt: string
  points: GpsPoint[]
  elapsedActiveSeconds: number
  status: 'tracking' | 'paused'
  selectedRouteId?: string
  savedAt: string
}
