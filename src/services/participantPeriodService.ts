import type { StudentJenjang } from '../types/student'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { cloudSyncService } from './supabase/cloudSyncService'
import { cloudCircuitBreaker } from './supabase/cloudCircuitBreaker'
import { cloudSyncCoordinator } from './supabase/cloudSyncCoordinator'
import { realtimeSubscriptionManager } from './supabase/realtimeSubscriptionManager'

export const LEGACY_LOMBA_OPTIONS = [
  'IPA Shigor',
  'IPA Kibar',
  'MTK Shigor',
  'MTK Kibar',
  'DMS (Darussalam Math and Science)',
] as const

export type LegacyLombaOption = (typeof LEGACY_LOMBA_OPTIONS)[number]

export const AWARD_OPTIONS = [
  'Juara 1',
  'Juara 2',
  'Juara 3',
  'Juara Harapan 1',
  'Juara Harapan 2',
  'Gold',
  'Silver',
  'Bronze',
  'Harapan 1',
  'Harapan 2',
] as const

export type AwardOption = (typeof AWARD_OPTIONS)[number]

/**
 * Returns numerical rank order for sorting awards:
 * Juara 1 / Gold (1) -> Juara 2 / Silver (2) -> Juara 3 / Bronze (3) -> Harapan 1 (4) -> Harapan 2 (5)
 */
export const getAwardRank = (award?: unknown): number => {
  if (!award || typeof award !== 'string') return 999
  const trimmed = award.trim().toLowerCase()
  if (trimmed === 'juara 1' || trimmed.startsWith('juara 1') || trimmed === 'gold' || trimmed.includes('gold')) return 1
  if (trimmed === 'juara 2' || trimmed.startsWith('juara 2') || trimmed === 'silver' || trimmed.includes('silver')) return 2
  if (trimmed === 'juara 3' || trimmed.startsWith('juara 3') || trimmed === 'bronze' || trimmed.includes('bronze')) return 3
  if (trimmed.includes('harapan 1') || trimmed.includes('harapn 1')) return 4
  if (trimmed.includes('harapan 2') || trimmed.includes('harapn 2')) return 5
  if (trimmed.includes('emas')) return 1.1
  if (trimmed.includes('perak')) return 2.1
  if (trimmed.includes('perunggu')) return 3.1
  return 100
}

/**
 * Normalizes competition category / lomba names (case-insensitive & variant matching)
 * to prevent duplicates like "Ipa Shigor" vs "ipa shigor" vs "IPA Shigor".
 */
export const normalizeCategoryName = (cat?: string): string => {
  if (!cat || typeof cat !== 'string') return 'Bidang Lainnya'
  const trimmed = cat.trim()
  const lower = trimmed.toLowerCase()

  // Match against standard legacy options case-insensitively
  if (lower === 'ipa shigor' || lower === 'ipa-shigor' || lower.includes('ipa shigor') || lower.includes('ipa_shigor')) {
    return 'IPA Shigor'
  }
  if (lower === 'ipa kibar' || lower === 'ipa-kibar' || lower.includes('ipa kibar') || lower.includes('ipa_kibar')) {
    return 'IPA Kibar'
  }
  if (lower === 'mtk shigor' || lower === 'mtk-shigor' || lower.includes('mtk shigor') || lower.includes('matematika shigor')) {
    return 'MTK Shigor'
  }
  if (lower === 'mtk kibar' || lower === 'mtk-kibar' || lower.includes('mtk kibar') || lower.includes('matematika kibar')) {
    return 'MTK Kibar'
  }
  if (lower === 'dms' || lower.startsWith('dms') || lower.includes('darussalam math and science')) {
    return 'DMS (Darussalam Math and Science)'
  }

  // Exact match with any other standard option case-insensitively
  for (const opt of LEGACY_LOMBA_OPTIONS) {
    if (opt.toLowerCase() === lower) {
      return opt
    }
  }

  return trimmed
}

export type WinnerRevealStatus = 'LOCKED' | 'UNLOCKED'

export interface CompetitionPeriod {
  id: string
  name: string // e.g. "OGSO 2026", "OGSO 2025"
  slug: string
  year: number
  description: string
  status: 'active' | 'completed' | 'archived'
  start_date: string
  end_date: string
  is_published: boolean
  publish_finalists?: boolean
  publish_champions?: boolean
  winner_reveal_status?: WinnerRevealStatus
  winner_unlocked_at?: string | null
  winner_unlocked_by?: string | null
  winner_locked_at?: string | null
  winner_locked_by?: string | null
  total_winners?: number
  total_participants?: number
  created_at: string
  updated_at: string
}

export interface PeriodWinner {
  id: string
  period_id: string
  student_name: string
  nisn_username: string
  campus: string
  jenjang?: StudentJenjang | string
  award: string // e.g. "Juara 1", "Juara 2", "Juara 3", "Juara Harapan 1", "Juara Harapan 2"
  category: string // e.g. "Matematika", "IPA / Sains", "IPA Shigor", "MTK Kibar"
  score?: number
  certificate_id?: string
  created_at: string
}

export interface PeriodCertificate {
  id: string
  period_id: string
  certificate_number: string // e.g. "CERT/OGSO-2026/WIN/001"
  certificate_type: 'winner' | 'participant'
  recipient_name: string
  nisn_username: string
  campus: string
  jenjang?: StudentJenjang | string
  award_title?: string // e.g. "Juara 1 Bidang Matematika"
  issue_date: string
  is_published: boolean
  is_revoked: boolean
  verification_code: string
  pdf_url?: string
  pdf_storage_path?: string
  pdf_file_name?: string
  pdf_file_size?: number
  uploaded_by?: string
  uploaded_at?: string
  created_at: string
}

const PERIODS_STORAGE_KEY = 'ogsoreg_periods_v5'
const WINNERS_STORAGE_KEY = 'ogsoreg_period_winners_v5'
const CERTIFICATES_STORAGE_KEY = 'ogsoreg_period_certs_v5'
const DELETED_PERIODS_KEY = 'ogsoreg_deleted_period_ids_v5'
const DELETED_WINNERS_KEY = 'ogsoreg_deleted_winner_ids_v5'
const DELETED_CERTS_KEY = 'ogsoreg_deleted_cert_ids_v5'
const WINNERS_MIGRATED_FLAG = 'ogsoreg_winners_migrated_v5'
const CERTS_MIGRATED_FLAG = 'ogsoreg_certs_migrated_v5'

export function getDeletedPeriodIds(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = localStorage.getItem(DELETED_PERIODS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return new Set(parsed)
    }
  } catch { }
  return new Set()
}

export function addDeletedPeriodIds(ids: string[]): void {
  if (typeof window === 'undefined' || ids.length === 0) return
  try {
    const set = getDeletedPeriodIds()
    ids.forEach((id) => {
      if (id) set.add(id)
    })
    localStorage.setItem(DELETED_PERIODS_KEY, JSON.stringify(Array.from(set)))
  } catch { }
}

export function removeDeletedPeriodId(id: string): void {
  if (typeof window === 'undefined' || !id) return
  try {
    const set = getDeletedPeriodIds()
    if (set.has(id)) {
      set.delete(id)
      localStorage.setItem(DELETED_PERIODS_KEY, JSON.stringify(Array.from(set)))
    }
  } catch { }
}

export function getDeletedWinnerIds(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = localStorage.getItem(DELETED_WINNERS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return new Set(parsed)
    }
  } catch { }
  return new Set()
}

export function addDeletedWinnerIds(ids: string[]): void {
  if (typeof window === 'undefined') return
  try {
    const set = getDeletedWinnerIds()
    ids.forEach((id) => set.add(id))
    localStorage.setItem(DELETED_WINNERS_KEY, JSON.stringify(Array.from(set)))
  } catch { }
}

export function removeDeletedWinnerId(id: string): void {
  if (typeof window === 'undefined') return
  try {
    const set = getDeletedWinnerIds()
    if (set.has(id)) {
      set.delete(id)
      localStorage.setItem(DELETED_WINNERS_KEY, JSON.stringify(Array.from(set)))
    }
  } catch { }
}

export function getDeletedCertIds(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = localStorage.getItem(DELETED_CERTS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return new Set(parsed)
    }
  } catch { }
  return new Set()
}

export function addDeletedCertIds(ids: string[]): void {
  if (typeof window === 'undefined') return
  try {
    const set = getDeletedCertIds()
    ids.forEach((id) => set.add(id))
    localStorage.setItem(DELETED_CERTS_KEY, JSON.stringify(Array.from(set)))
  } catch { }
}

// Helper to sort competition periods from newest to oldest:
// 1. Year descending (e.g. 2027 -> 2026 -> 2025 -> 2024)
// 2. start_date descending
// 3. created_at descending
export const sortPeriodsNewestFirst = (periods: CompetitionPeriod[]): CompetitionPeriod[] => {
  return [...periods].sort((a, b) => {
    const yearA = Number(a?.year) || (a?.start_date ? new Date(a.start_date).getFullYear() : 0)
    const yearB = Number(b?.year) || (b?.start_date ? new Date(b.start_date).getFullYear() : 0)
    if (yearA !== yearB) return yearB - yearA

    const dateA = a?.start_date ? new Date(a.start_date).getTime() : 0
    const dateB = b?.start_date ? new Date(b.start_date).getTime() : 0
    if (dateA !== dateB) return dateB - dateA

    const createdA = a?.created_at ? new Date(a.created_at).getTime() : 0
    const createdB = b?.created_at ? new Date(b.created_at).getTime() : 0
    return createdB - createdA
  })
}

/**
 * Checks whether a period belongs to legacy format (year <= 2025).
 * The Jenjang system only applies starting from competition year 2026 onwards.
 */
export function isPeriodLegacyYear(periodId?: string, periodName?: string): boolean {
  if (periodName) {
    const match = periodName.match(/\b(20\d\d)\b/)
    if (match) return parseInt(match[1], 10) <= 2025
    if (periodName.includes('2025') || periodName.includes('2024') || periodName.includes('2023')) return true
  }

  if (!periodId) return false

  const idMatch = periodId.match(/\b(20\d\d)\b/)
  if (idMatch) {
    return parseInt(idMatch[1], 10) <= 2025
  }
  if (periodId.includes('2025') || periodId.includes('2024') || periodId.includes('2023')) return true

  const cleanId = periodId.startsWith('period-') ? periodId.replace('period-', '') : periodId

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(PERIODS_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          const found = parsed.find(
            (p) =>
              p &&
              (p.id === periodId ||
                p.id === cleanId ||
                p.id === `period-${cleanId}` ||
                p.slug === periodId ||
                p.slug === cleanId ||
                p.name === periodId)
          )
          if (found) {
            if (found.name) {
              const nameMatch = found.name.match(/\b(20\d\d)\b/)
              if (nameMatch) return parseInt(nameMatch[1], 10) <= 2025
              if (found.name.includes('2025') || found.name.includes('2024') || found.name.includes('2023')) return true
            }
            if (found.slug && (found.slug.includes('2025') || found.slug.includes('2024'))) return true
            if (found.year) {
              return Number(found.year) <= 2025
            }
          }
        }
      }
    } catch { }
  }

  const init = INITIAL_PERIODS.find(
    (p) =>
      p &&
      (p.id === periodId ||
        p.id === cleanId ||
        p.id === `period-${cleanId}` ||
        p.slug === periodId ||
        p.name === periodId)
  )
  if (init) {
    if (init.name && (init.name.includes('2025') || init.name.includes('2024'))) return true
    if (init.year) return Number(init.year) <= 2025
  }

  return false
}

// Initial seed periods for OGSO (OGSO 2026 is upcoming/in-progress, so winners & certs start at 0)
const INITIAL_PERIODS: CompetitionPeriod[] = [
  {
    id: 'period-ogso-2026',
    name: 'OGSO 2026',
    slug: 'ogso-2026',
    year: 2026,
    description: 'Olimpiade Gontor Sains & Matematika Tingkat Seluruh Kampus 2026',
    status: 'active',
    start_date: '2026-01-10',
    end_date: '2026-12-05',
    is_published: true,
    publish_finalists: true,
    publish_champions: false,
    winner_reveal_status: 'LOCKED',
    total_winners: 0,
    total_participants: 0,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'period-ogso-2025',
    name: 'OGSO 2025',
    slug: 'ogso-2025',
    year: 2025,
    description: 'Olimpiade Gontor Sains & Matematika 2025 (Arsip Resmi)',
    status: 'completed',
    start_date: '2025-01-15',
    end_date: '2025-10-25',
    is_published: true,
    publish_finalists: true,
    publish_champions: true,
    winner_reveal_status: 'UNLOCKED',
    total_winners: 15,
    total_participants: 120,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-10-30T00:00:00Z',
  },
  {
    id: 'period-ogso-2024',
    name: 'OGSO 2024',
    slug: 'ogso-2024',
    year: 2024,
    description: 'Olimpiade Gontor Sains & Matematika 2024 (Arsip Resmi)',
    status: 'archived',
    start_date: '2024-01-15',
    end_date: '2024-10-28',
    is_published: true,
    publish_finalists: true,
    publish_champions: true,
    winner_reveal_status: 'UNLOCKED',
    total_winners: 12,
    total_participants: 98,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-11-01T00:00:00Z',
  },
]

// Names of pre-seeded dummy records that must be purged to respect user-created data
export const DUMMY_STUDENT_NAMES = new Set([
  'bilal akbar',
  'fikri haikal',
  'm. rizky pratama',
  'maryam jameela',
  'rayhan al-ghifari',
  'annisa rahmawati',
  'dzaky mubarak',
  'zahra kamila',
  'dafa al-fatih',
  'khadijah al-kubro',
  'ahmad fauzi',
  'nurul hidayah',
  'tariq ziyad',
  'syifa az-zahra',
  'salman farisi',
  'nainawa annabila',
  'nashir azzuhri',
  'amanda nur',
  'nur amanda',
  'lathiif rahman',
  'alya nashwa',
  'ghovva marshandi',
  'humaira salsabila',
  'farhan ramadhan',
])

export const DUMMY_WINNER_IDS = new Set([
  'win-2026-01', 'win-2026-02', 'win-2026-03', 'win-2026-04', 'win-2026-05', 'win-2026-06',
  'win-2025-01', 'win-2025-02', 'win-2025-03', 'win-2025-04', 'win-2025-05', 'win-2025-06',
  'win-2025-07', 'win-2025-08', 'win-2025-09', 'win-2025-10', 'win-2025-11', 'win-2025-12',
  'win-2025-13', 'win-2025-14', 'win-2025-15',
])

export const DUMMY_CERT_IDS = new Set([
  'cert-part-2026-01',
  'cert-part-2026-02',
  'cert-part-2026-03',
  'cert-win-2026-01',
  'cert-win-2026-02',
  'cert-win-2026-03',
  'cert-win-2026-04',
  'cert-win-2026-05',
])

/**
 * Validates whether a certificate is an invalid or unstarted 2026 dummy participant certificate
 */
export const isInvalidCert = (c: PeriodCertificate | null | undefined): boolean => {
  if (!c) return true
  const id = (c.id || '').toLowerCase()
  const certNum = (c.certificate_number || '').toLowerCase()
  const verCode = (c.verification_code || '').toLowerCase()
  const recName = (c.recipient_name || (c as unknown as { student_name?: string }).student_name || '').trim().toLowerCase()
  const periodId = (c.period_id || '').toLowerCase()

  // 1. Explicitly purged dummy student names
  if (DUMMY_STUDENT_NAMES.has(recName)) return true

  // 2. Explicit dummy certificate IDs or codes
  if (
    DUMMY_CERT_IDS.has(c.id) ||
    id.startsWith('cert-part-2026-') ||
    certNum.includes('2026/part') ||
    verCode.includes('2026-part')
  ) {
    return true
  }

  // 3. Participant certificates for 2026 (competition has not started/finished yet)
  if ((periodId === 'period-ogso-2026' || periodId.includes('2026')) && c.certificate_type === 'participant') {
    return true
  }

  return false
}

class ParticipantPeriodService {
  private isCloudSyncing = false
  private hasInitializedCloud = false

  constructor() {
    this.initCloudSync()
  }

  private lastCloudSyncTime: number = 0
  private readonly FULL_SYNC_COOLDOWN_MS = 5 * 60 * 1000 // 5 minutes throttle

  private initCloudSync() {
    if (this.hasInitializedCloud || typeof window === 'undefined') return
    this.hasInitializedCloud = true

    setTimeout(() => {
      if (cloudCircuitBreaker.canExecuteQuery()) {
        this.syncFromCloud().catch(() => { })
      }
    }, 500)

    // Centralized sync coordinator handler
    cloudSyncCoordinator.registerHandler('periods_winners', 3, (force) => this.syncFromCloud(force))

    // Centralized realtime subscription
    if (isSupabaseConfigured()) {
      realtimeSubscriptionManager.registerChannel('realtime:periods_winners', (channel) => {
        channel
          .on('postgres_changes', { event: '*', schema: 'public', table: 'competition_periods' }, () => {
            if (cloudCircuitBreaker.canExecuteQuery()) this.syncFromCloud().catch(() => { })
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'competition_winners' }, () => {
            if (cloudCircuitBreaker.canExecuteQuery()) this.syncFromCloud().catch(() => { })
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'competition_certificates' }, () => {
            if (cloudCircuitBreaker.canExecuteQuery()) this.syncFromCloud().catch(() => { })
          })
      })

      cloudSyncService.subscribeCloudSetting('competition_periods', () => {
        if (cloudCircuitBreaker.canExecuteQuery()) this.syncFromCloud(true).catch(() => { })
      })
      cloudSyncService.subscribeCloudSetting('winner_reveal_statuses', () => {
        if (cloudCircuitBreaker.canExecuteQuery()) this.syncFromCloud(true).catch(() => { })
      })
      cloudSyncService.subscribeCloudSetting('competition_certificates', () => {
        if (cloudCircuitBreaker.canExecuteQuery()) this.syncFromCloud().catch(() => { })
      })
    }
  }

  async syncFromCloud(force: boolean = false): Promise<void> {
    if (!isSupabaseConfigured() || !cloudCircuitBreaker.canExecuteQuery() || this.isCloudSyncing) return
    const now = Date.now()
    if (!force && now - this.lastCloudSyncTime < this.FULL_SYNC_COOLDOWN_MS) {
      return
    }
    this.lastCloudSyncTime = now
    this.isCloudSyncing = true
    try {
      // 1. Periods Sync
      try {
        const cloudDeletedPeriods = await cloudSyncService.getCloudSetting<string[]>('deleted_period_ids', [])
        if (Array.isArray(cloudDeletedPeriods) && cloudDeletedPeriods.length > 0) {
          addDeletedPeriodIds(cloudDeletedPeriods)
        }
      } catch { }

      const deletedPeriodSet = getDeletedPeriodIds()

      let cloudPeriods: CompetitionPeriod[] | null = null
      if (isSupabaseConfigured()) {
        try {
          const { data: dbPeriods } = await supabase.from('competition_periods').select('*')
          if (dbPeriods && Array.isArray(dbPeriods) && dbPeriods.length > 0) {
            cloudPeriods = dbPeriods as CompetitionPeriod[]
          }
        } catch { }
      }
      const appSettingsPeriods = await cloudSyncService.getCloudSetting<CompetitionPeriod[] | null>('competition_periods', null)
      if (appSettingsPeriods && Array.isArray(appSettingsPeriods) && appSettingsPeriods.length > 0) {
        if (!cloudPeriods || cloudPeriods.length === 0) {
          cloudPeriods = appSettingsPeriods
        } else {
          const cpIds = new Set(cloudPeriods.map((p) => p.id))
          const missing = appSettingsPeriods.filter((p) => !cpIds.has(p.id))
          cloudPeriods = [...cloudPeriods, ...missing]
        }
      }

      // Filter out deleted periods and clean up lingering records in cloud
      const lingeringPeriodIds: string[] = []
      if (cloudPeriods && Array.isArray(cloudPeriods)) {
        cloudPeriods = cloudPeriods.filter((p) => {
          if (deletedPeriodSet.has(p.id) || (p.slug && deletedPeriodSet.has(p.slug))) {
            lingeringPeriodIds.push(p.id)
            return false
          }
          return true
        })
      }
      if (lingeringPeriodIds.length > 0 && isSupabaseConfigured()) {
        supabase.from('competition_periods').delete().in('id', lingeringPeriodIds).then(() => { })
      }

      // Merge authoritative winner_reveal_statuses from app_settings (safe metadata, no winner names)
      let revealStatusMap: Record<string, WinnerRevealStatus> = {}
      try {
        const cloudStatuses = await cloudSyncService.getCloudSetting<Record<string, WinnerRevealStatus>>('winner_reveal_statuses', {})
        if (cloudStatuses && typeof cloudStatuses === 'object') {
          revealStatusMap = cloudStatuses
        }
      } catch { }

      if (cloudPeriods && Array.isArray(cloudPeriods) && cloudPeriods.length > 0) {
        const localPeriods = this.getPeriods().filter((p) => !deletedPeriodSet.has(p.id) && (!p.slug || !deletedPeriodSet.has(p.slug)))
        const localById = new Map(localPeriods.map((lp) => [lp.id, lp]))
        cloudPeriods = cloudPeriods.map((p) => {
          const localMatch = localById.get(p.id)
          const localIsNewer =
            localMatch &&
            new Date(localMatch.updated_at || 0).getTime() > new Date(p.updated_at || 0).getTime()
          if (localIsNewer && localMatch?.winner_reveal_status) {
            return {
              ...p,
              winner_reveal_status: localMatch.winner_reveal_status,
              publish_champions: localMatch.winner_reveal_status === 'UNLOCKED',
              updated_at: localMatch.updated_at,
            }
          }
          const overrideStatus = revealStatusMap[p.id]
          if (overrideStatus === 'LOCKED' || overrideStatus === 'UNLOCKED') {
            return {
              ...p,
              winner_reveal_status: overrideStatus,
              publish_champions: overrideStatus === 'UNLOCKED',
            }
          }
          if (
            localMatch &&
            !p.winner_reveal_status &&
            localMatch.winner_reveal_status &&
            new Date(localMatch.updated_at || 0).getTime() >= new Date(p.updated_at || 0).getTime()
          ) {
            return {
              ...p,
              winner_reveal_status: localMatch.winner_reveal_status,
              publish_champions: localMatch.winner_reveal_status === 'UNLOCKED',
            }
          }
          return p
        })
        const cloudIdSet = new Set(cloudPeriods.map((p) => p.id))
        const unuploaded = localPeriods.filter((p) => !cloudIdSet.has(p.id) && !INITIAL_PERIODS.some((ip) => ip.id === p.id))
        const merged = sortPeriodsNewestFirst([...cloudPeriods, ...unuploaded].filter((p) => !deletedPeriodSet.has(p.id) && (!p.slug || !deletedPeriodSet.has(p.slug))))
        localStorage.setItem(PERIODS_STORAGE_KEY, JSON.stringify(merged))
        window.dispatchEvent(new CustomEvent('ogsoreg_periods_updated'))
        if (unuploaded.length > 0) {
          this.uploadPeriodsToCloud(merged).catch(() => { })
        }
      } else {
        const localPeriods = this.getPeriods()
          .filter((p) => !deletedPeriodSet.has(p.id) && (!p.slug || !deletedPeriodSet.has(p.slug)))
          .map((p) => {
            const overrideStatus = revealStatusMap[p.id]
            if (overrideStatus === 'LOCKED' || overrideStatus === 'UNLOCKED') {
              return { ...p, winner_reveal_status: overrideStatus, publish_champions: overrideStatus === 'UNLOCKED' }
            }
            return p
          })
        if (localPeriods.length > 0) {
          localStorage.setItem(PERIODS_STORAGE_KEY, JSON.stringify(localPeriods))
          window.dispatchEvent(new CustomEvent('ogsoreg_periods_updated'))
          this.uploadPeriodsToCloud(localPeriods).catch(() => { })
        }
      }

      // 2. Winners Sync: Fetch from direct table AND app_settings
      try {
        const cloudDeletedWinners = await cloudSyncService.getCloudSetting<string[]>('deleted_winner_ids', [])
        if (Array.isArray(cloudDeletedWinners) && cloudDeletedWinners.length > 0) {
          addDeletedWinnerIds(cloudDeletedWinners)
        }
      } catch { }

      const deletedWinnerSet = getDeletedWinnerIds()

      let cloudWinners: PeriodWinner[] | null = null
      let isAuthenticatedSession = false
      if (typeof window !== 'undefined' && window.sessionStorage) {
        try {
          const rawProfile = window.sessionStorage.getItem('ogsoreg_active_session_profile_v2')
          if (rawProfile) {
            const parsedProfile = JSON.parse(rawProfile)
            if (parsedProfile && (parsedProfile.role === 'super_admin' || parsedProfile.role === 'campus_admin')) {
              isAuthenticatedSession = true
            }
          }
        } catch { }
      }
      if (isSupabaseConfigured()) {
        try {
          const { data: sessionData } = await supabase.auth.getSession()
          if (sessionData?.session?.user) {
            isAuthenticatedSession = true
          }
        } catch { }

        try {
          const { data: dbWinners, error } = await supabase.from('competition_winners').select('*')
          if (!error && dbWinners && Array.isArray(dbWinners)) {
            cloudWinners = dbWinners.map((w: any) => {
              let extra: any = {}
              try {
                extra = w.notes ? JSON.parse(w.notes) : {}
              } catch { }
              return {
                id: w.id,
                period_id: w.period_id,
                student_name: w.student_name,
                campus: w.campus,
                category: w.category,
                award: w.award,
                score: w.score !== null && w.score !== undefined ? Number(w.score) : undefined,
                nisn_username: extra.nisn_username || w.student_id || '',
                jenjang: extra.jenjang || undefined,
                certificate_id: extra.certificate_id || undefined,
                created_at: w.created_at,
              }
            })
          }
        } catch { }
      }

      // Security: Only read legacy app_settings winners for UNLOCKED periods (or when authenticated).
      // This restores Season 1-4 winners while keeping the newest LOCKED season completely private.
      const unlockedPeriodIds = new Set<string>()
      this.getPeriods()
        .filter((p) => p.winner_reveal_status === 'UNLOCKED')
        .forEach((p) => {
          unlockedPeriodIds.add(p.id)
          if (p.slug) unlockedPeriodIds.add(p.slug)
          if (p.id.startsWith('period-')) unlockedPeriodIds.add(p.id.replace('period-', ''))
        })

      try {
        const appSettingsWinners = await cloudSyncService.getCloudSetting<PeriodWinner[] | null>('competition_winners', null)
        if (appSettingsWinners && Array.isArray(appSettingsWinners) && appSettingsWinners.length > 0) {
          const safeAppWinners = isAuthenticatedSession
            ? appSettingsWinners
            : appSettingsWinners.filter((w) => w && unlockedPeriodIds.has(w.period_id))
          if (!cloudWinners || cloudWinners.length === 0) {
            cloudWinners = safeAppWinners
          } else {
            const cwIds = new Set(cloudWinners.map((w) => w.id))
            const missing = safeAppWinners.filter((w) => !cwIds.has(w.id))
            cloudWinners = [...cloudWinners, ...missing]
          }
        }
      } catch { }

      // Filter out deleted winners and clean up lingering records in cloud
      const lingeringWinnerIds: string[] = []
      if (cloudWinners && Array.isArray(cloudWinners)) {
        cloudWinners = cloudWinners.filter((w) => {
          if (deletedWinnerSet.has(w.id)) {
            lingeringWinnerIds.push(w.id)
            return false
          }
          return true
        })
      }
      if (lingeringWinnerIds.length > 0 && isSupabaseConfigured()) {
        supabase.from('competition_winners').delete().in('id', lingeringWinnerIds).then(() => { })
      }

      const localWinners = this.getWinners().filter((w) => !deletedWinnerSet.has(w.id))
      if (cloudWinners && Array.isArray(cloudWinners)) {
        const cloudIdSet = new Set(cloudWinners.map((w) => w.id))
        const unuploaded = isAuthenticatedSession
          ? localWinners.filter((w) => !cloudIdSet.has(w.id) && !deletedWinnerSet.has(w.id))
          : []
        const mergedRaw = [...cloudWinners, ...unuploaded].filter((w) => !deletedWinnerSet.has(w.id))
        const merged = isAuthenticatedSession
          ? mergedRaw
          : mergedRaw.filter((w) => unlockedPeriodIds.has(w.period_id))
        localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(merged))
        window.dispatchEvent(new CustomEvent('ogsoreg_winners_updated'))
        if (unuploaded.length > 0 && isAuthenticatedSession) {
          this.uploadWinnersToCloud(merged).catch(() => { })
        }
      } else if (localWinners.length > 0 && isAuthenticatedSession) {
        this.uploadWinnersToCloud(localWinners).catch(() => { })
      } else if (!isAuthenticatedSession) {
        const safePublic = localWinners.filter((w) => unlockedPeriodIds.has(w.period_id))
        localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(safePublic))
        window.dispatchEvent(new CustomEvent('ogsoreg_winners_updated'))
      }

      // 3. Certificates Sync
      try {
        const cloudDeletedCerts = await cloudSyncService.getCloudSetting<string[]>('deleted_cert_ids', [])
        if (Array.isArray(cloudDeletedCerts) && cloudDeletedCerts.length > 0) {
          addDeletedCertIds(cloudDeletedCerts)
        }
      } catch { }

      const deletedCertSet = getDeletedCertIds()
      let cloudCerts = await cloudSyncService.getCloudSetting<PeriodCertificate[] | null>('competition_certificates', null)
      if (cloudCerts && Array.isArray(cloudCerts)) {
        cloudCerts = cloudCerts.filter((c) => !deletedCertSet.has(c.id) && !isInvalidCert(c))
      }

      const localCerts = this.getCertificates().filter((c) => !deletedCertSet.has(c.id) && !isInvalidCert(c))
      if (cloudCerts && Array.isArray(cloudCerts) && cloudCerts.length > 0) {
        const cloudIdSet = new Set(cloudCerts.map((c) => c.id))
        const unuploaded = localCerts.filter((c) => !cloudIdSet.has(c.id) && !deletedCertSet.has(c.id))
        const merged = [...cloudCerts, ...unuploaded].filter((c) => !deletedCertSet.has(c.id))
        localStorage.setItem(CERTIFICATES_STORAGE_KEY, JSON.stringify(merged))
        window.dispatchEvent(new CustomEvent('ogsoreg_certificates_updated'))
        if (unuploaded.length > 0) {
          cloudSyncService.saveCloudSetting('competition_certificates', merged)
        }
      } else if (localCerts.length > 0) {
        cloudSyncService.saveCloudSetting('competition_certificates', localCerts)
      }
    } catch (err) {
      console.warn('[ParticipantPeriodService] Cloud sync error:', err)
    } finally {
      this.isCloudSyncing = false
    }
  }

  async uploadWinnersToCloud(winners: PeriodWinner[]): Promise<void> {
    if (!isSupabaseConfigured() || !cloudCircuitBreaker.canExecuteQuery() || winners.length === 0) return
    try {
      // Security: Never store winners in public app_settings table. Only upsert to RLS-protected competition_winners.
      const rows = winners.map((w) => ({
        id: w.id,
        period_id: w.period_id,
        student_id: w.nisn_username || null,
        student_name: w.student_name,
        campus: w.campus,
        category: w.category,
        award: w.award,
        rank: getAwardRank(w.award),
        score: w.score ?? null,
        notes: JSON.stringify({
          jenjang: w.jenjang,
          certificate_id: w.certificate_id,
          nisn_username: w.nisn_username,
        }),
        updated_at: new Date().toISOString(),
      }))

      // Batch in chunks of 50
      for (let i = 0; i < rows.length; i += 50) {
        const chunk = rows.slice(i, i + 50)
        const { error } = await supabase.from('competition_winners').upsert(chunk)
        if (error && cloudCircuitBreaker.isQuotaRestrictionError(error)) {
          cloudCircuitBreaker.recordError(error)
          break
        }
      }
    } catch (err) {
      if (cloudCircuitBreaker.isQuotaRestrictionError(err)) {
        cloudCircuitBreaker.recordError(err)
      }
      console.warn('[ParticipantPeriodService] Upload winners to cloud failed:', err)
    }
  }

  async uploadPeriodsToCloud(periods: CompetitionPeriod[]): Promise<void> {
    if (!isSupabaseConfigured() || !cloudCircuitBreaker.canExecuteQuery() || periods.length === 0) return
    try {
      await cloudSyncService.saveCloudSetting('competition_periods', periods)
      const baseRows = periods.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        year: Number(p.year) || 2026,
        description: p.description || '',
        status: p.status || 'active',
        start_date: p.start_date ? new Date(p.start_date).toISOString() : null,
        end_date: p.end_date ? new Date(p.end_date).toISOString() : null,
        is_published: p.is_published !== undefined ? p.is_published : true,
        total_winners: p.total_winners || 0,
        total_participants: p.total_participants || 0,
        updated_at: new Date().toISOString(),
      }))
      const extendedRows = baseRows.map((row, idx) => ({
        ...row,
        publish_finalists: periods[idx].publish_finalists !== undefined ? periods[idx].publish_finalists : true,
        publish_champions: periods[idx].winner_reveal_status === 'UNLOCKED',
        winner_reveal_status: periods[idx].winner_reveal_status || 'LOCKED',
      }))
      const { error } = await supabase.from('competition_periods').upsert(extendedRows)
      if (error) {
        if (cloudCircuitBreaker.isQuotaRestrictionError(error)) {
          cloudCircuitBreaker.recordError(error)
        } else if (error.message && error.message.includes('schema cache')) {
          await supabase.from('competition_periods').upsert(baseRows)
        }
      }
    } catch (err) {
      if (cloudCircuitBreaker.isQuotaRestrictionError(err)) {
        cloudCircuitBreaker.recordError(err)
      }
      console.warn('[ParticipantPeriodService] Upload periods to cloud failed:', err)
    }
  }

  async forceFullCloudSync(): Promise<{ winners: number; periods: number; certificates: number }> {
    await this.syncFromCloud()
    const allWinners = this.getWinners()
    const allPeriods = this.getPeriods()
    const allCerts = this.getCertificates()
    if (allWinners.length > 0) {
      await this.uploadWinnersToCloud(allWinners)
    }
    if (allPeriods.length > 0) {
      await this.uploadPeriodsToCloud(allPeriods)
    }
    if (allCerts.length > 0) {
      await cloudSyncService.saveCloudSetting('competition_certificates', allCerts)
    }
    return {
      winners: allWinners.length,
      periods: allPeriods.length,
      certificates: allCerts.length,
    }
  }

  // Periods: Guaranteed to always sort newest to oldest
  getPeriods(): CompetitionPeriod[] {
    const deletedPeriodSet = getDeletedPeriodIds()
    if (typeof window === 'undefined') {
      return sortPeriodsNewestFirst(INITIAL_PERIODS.filter((ip) => !deletedPeriodSet.has(ip.id) && (!ip.slug || !deletedPeriodSet.has(ip.slug))))
    }
    try {
      const raw = localStorage.getItem(PERIODS_STORAGE_KEY)
      let list: CompetitionPeriod[]
      if (!raw) {
        list = sortPeriodsNewestFirst(INITIAL_PERIODS.filter((ip) => !deletedPeriodSet.has(ip.id) && (!ip.slug || !deletedPeriodSet.has(ip.slug))))
      } else {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Ensure default INITIAL_PERIODS are merged if missing and not deleted
          const existingIds = new Set(parsed.map((p) => p?.id))
          const missing = INITIAL_PERIODS.filter((ip) => !existingIds.has(ip.id) && !deletedPeriodSet.has(ip.id) && (!ip.slug || !deletedPeriodSet.has(ip.slug)))
          const combined = missing.length > 0 ? [...parsed, ...missing] : parsed
          list = sortPeriodsNewestFirst(combined.filter((p) => p && !deletedPeriodSet.has(p.id) && (!p.slug || !deletedPeriodSet.has(p.slug))))
        } else {
          list = sortPeriodsNewestFirst(INITIAL_PERIODS.filter((ip) => !deletedPeriodSet.has(ip.id) && (!ip.slug || !deletedPeriodSet.has(ip.slug))))
        }
      }

      // Always dynamically calculate and sync total_winners from actual winners in storage
      // Rule: Only the newest season defaults to LOCKED; all earlier seasons default to UNLOCKED.
      const allWinners = this.getWinners()
      const synced = list.map((p, idx) => {
        const nameMatch = p.name ? p.name.match(/\b(20\d\d)\b/) : null
        const correctYear = nameMatch ? parseInt(nameMatch[1], 10) : Number(p.year)
        const pWinners = allWinners.filter((w) => {
          if (!w || !w.period_id) return false
          if (w.period_id === p.id || (p.slug && w.period_id === p.slug)) return true
          if (p.id.startsWith('period-') && w.period_id === p.id.replace('period-', '')) return true
          return false
        })
        const defaultRevealStatus: WinnerRevealStatus = idx === 0 ? 'LOCKED' : 'UNLOCKED'
        const effectiveRevealStatus: WinnerRevealStatus =
          p.winner_reveal_status === 'UNLOCKED' || p.winner_reveal_status === 'LOCKED'
            ? p.winner_reveal_status
            : defaultRevealStatus
        return {
          ...p,
          year: correctYear,
          winner_reveal_status: effectiveRevealStatus,
          publish_champions: effectiveRevealStatus === 'UNLOCKED',
          total_winners: pWinners.length,
        }
      })

      localStorage.setItem(PERIODS_STORAGE_KEY, JSON.stringify(synced))
      return synced
    } catch {
      return sortPeriodsNewestFirst(INITIAL_PERIODS.filter((ip) => !deletedPeriodSet.has(ip.id) && (!ip.slug || !deletedPeriodSet.has(ip.slug))))
    }
  }

  getPeriodById(id: string): CompetitionPeriod | null {
    const list = this.getPeriods()
    if (!Array.isArray(list)) return null
    return list.find((p) => p && (p.id === id || p.slug === id)) || null
  }

  savePeriod(period: Partial<CompetitionPeriod> & { name: string; year: number }): CompetitionPeriod {
    const list = this.getPeriods()
    const nameMatch = period.name ? period.name.match(/\b(20\d\d)\b/) : null
    const effectiveYear = nameMatch ? parseInt(nameMatch[1], 10) : Number(period.year)
    const id = period.id || `period-ogso-${effectiveYear}-${Date.now().toString(36)}`
    const slug = period.slug || `ogso-${effectiveYear}`
    const now = new Date().toISOString()

    const existingIdx = list.findIndex((p) => p && p.id === id)
    let saved: CompetitionPeriod

    if (existingIdx >= 0) {
      saved = {
        ...list[existingIdx],
        ...period,
        id,
        slug,
        year: effectiveYear,
        updated_at: now,
      }
      list[existingIdx] = saved
    } else {
      saved = {
        id,
        name: period.name,
        slug,
        year: effectiveYear,
        description: period.description || `Olimpiade Gontor Sains & Matematika ${effectiveYear}`,
        status: period.status || 'active',
        start_date: period.start_date || `${effectiveYear}-01-01`,
        end_date: period.end_date || `${effectiveYear}-12-31`,
        is_published: period.is_published !== undefined ? period.is_published : true,
        publish_finalists: period.publish_finalists !== undefined ? period.publish_finalists : true,
        publish_champions: period.winner_reveal_status === 'UNLOCKED',
        winner_reveal_status: period.winner_reveal_status || 'LOCKED',
        created_at: now,
        updated_at: now,
      }
      list.push(saved)
    }

    removeDeletedPeriodId(saved.id)
    if (saved.slug) removeDeletedPeriodId(saved.slug)

    // Always sort newest to oldest when saving any period
    let sorted = sortPeriodsNewestFirst(list)
    // When a brand-new season becomes the newest period, ensure older seasons without an explicit Super Admin lock are UNLOCKED
    if (existingIdx < 0 && sorted[0]?.id === saved.id) {
      sorted = sorted.map((p, idx) =>
        idx > 0 && !p.winner_locked_by
          ? { ...p, winner_reveal_status: 'UNLOCKED', publish_champions: true }
          : p
      )
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem(PERIODS_STORAGE_KEY, JSON.stringify(sorted))
      window.dispatchEvent(new CustomEvent('ogsoreg_periods_updated'))
    }

    // Persist to Cloud
    cloudSyncService.saveCloudSetting('competition_periods', sorted)
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      const baseRow = {
        id: saved.id,
        name: saved.name,
        slug: saved.slug,
        year: Number(saved.year) || 2026,
        description: saved.description || '',
        status: saved.status || 'active',
        start_date: saved.start_date ? new Date(saved.start_date).toISOString() : null,
        end_date: saved.end_date ? new Date(saved.end_date).toISOString() : null,
        is_published: saved.is_published !== undefined ? saved.is_published : true,
        total_winners: saved.total_winners || 0,
        total_participants: saved.total_participants || 0,
        updated_at: new Date().toISOString(),
      }
      const extendedRow = {
        ...baseRow,
        publish_finalists: saved.publish_finalists !== undefined ? saved.publish_finalists : true,
        publish_champions: saved.winner_reveal_status === 'UNLOCKED',
        winner_reveal_status: saved.winner_reveal_status || 'LOCKED',
      }
      supabase.from('competition_periods').upsert(extendedRow).then(({ error }) => {
        if (error) {
          if (cloudCircuitBreaker.isQuotaRestrictionError(error)) {
            cloudCircuitBreaker.recordError(error)
          } else if (error.message && error.message.includes('schema cache')) {
            supabase.from('competition_periods').upsert(baseRow).then(() => {})
          } else {
            console.warn('[ParticipantPeriodService] Direct period upsert warning:', error.message)
          }
        }
      })
    }
    return saved
  }

  deletePeriod(id: string): boolean {
    const period = this.getPeriodById(id)
    const toDeleteIds = [id]
    if (period?.slug) toDeleteIds.push(period.slug)
    addDeletedPeriodIds(toDeleteIds)
    cloudSyncService.saveCloudSetting('deleted_period_ids', Array.from(getDeletedPeriodIds())).catch(() => { })

    const deletedSet = getDeletedPeriodIds()
    const list = this.getPeriods().filter((p) => p && !deletedSet.has(p.id) && (!p.slug || !deletedSet.has(p.slug)))
    const sorted = sortPeriodsNewestFirst(list)
    if (typeof window !== 'undefined') {
      localStorage.setItem(PERIODS_STORAGE_KEY, JSON.stringify(sorted))
      window.dispatchEvent(new CustomEvent('ogsoreg_periods_updated'))
    }

    // Persist to Cloud
    cloudSyncService.saveCloudSetting('competition_periods', sorted)
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      supabase.from('competition_periods').delete().or(`id.eq.${id},slug.eq.${id}`).then(({ error }) => {
        if (error) {
          if (cloudCircuitBreaker.isQuotaRestrictionError(error)) cloudCircuitBreaker.recordError(error)
          console.warn('[ParticipantPeriodService] Direct period delete warning:', error.message)
        }
      })
    }
    return true
  }

  // One-time migration for winners
  private ensureWinnersMigrated(): void {
    if (typeof window === 'undefined') return
    const isMigrated = localStorage.getItem(WINNERS_MIGRATED_FLAG) === 'true'
    if (isMigrated) return

    const combinedMap = new Map<string, PeriodWinner>()
    const deletedSet = getDeletedWinnerIds()
    const PREVIOUS_KEYS = [
      'ogsoreg_period_winners_v5',
      'ogsoreg_period_winners_v4',
      'ogsoreg_period_winners_v3',
      'ogsoreg_period_winners_v2',
      'ogsoreg_period_winners_v1',
      'ogsoreg_period_winners',
    ]

    for (const key of PREVIOUS_KEYS) {
      const raw = localStorage.getItem(key)
      if (raw) {
        try {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              if (item && item.id && !combinedMap.has(item.id) && !deletedSet.has(item.id)) {
                combinedMap.set(item.id, item)
              }
            }
          }
        } catch { }
      }
    }

    const list = Array.from(combinedMap.values()).filter((w) => {
      if (!w || !w.student_name) return false
      const nameLower = (w.student_name || '').trim().toLowerCase()
      const isDummy =
        DUMMY_STUDENT_NAMES.has(nameLower) &&
        (DUMMY_WINNER_IDS.has(w.id) || w.id.startsWith('win-2025-') || w.id.startsWith('win-2026-'))
      return !isDummy && !deletedSet.has(w.id)
    })

    localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(list))
    localStorage.setItem(WINNERS_MIGRATED_FLAG, 'true')
  }

  // Winners
  getWinners(periodId?: string): PeriodWinner[] {
    if (typeof window === 'undefined') {
      return []
    }
    this.ensureWinnersMigrated()

    const deletedSet = getDeletedWinnerIds()
    let list: PeriodWinner[] = []

    try {
      const raw = localStorage.getItem(WINNERS_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          list = parsed.filter((w) => w && w.id && !deletedSet.has(w.id))
        }
      }
    } catch {
      list = []
    }

    if (periodId) {
      const p = this.getPeriodById(periodId)
      const allowedIds = new Set<string>([periodId])
      if (periodId.startsWith('period-')) {
        allowedIds.add(periodId.replace('period-', ''))
      } else {
        allowedIds.add(`period-${periodId}`)
      }
      if (p) {
        allowedIds.add(p.id)
        if (p.slug) allowedIds.add(p.slug)
      }

      list = list.filter((w) => w && w.period_id && allowedIds.has(w.period_id))
    }

    let hasDirtyLegacyJenjang = false
    const normalized = list.map((w) => {
      const isLegacy = isPeriodLegacyYear(w.period_id)
      if (isLegacy && w.jenjang) {
        hasDirtyLegacyJenjang = true
      }
      return {
        ...w,
        jenjang: isLegacy ? undefined : w.jenjang,
        category: normalizeCategoryName(w.category),
      }
    })

    // If storage contains winners from <= 2025 that erroneously had a jenjang, permanently sanitize them
    if (hasDirtyLegacyJenjang && typeof window !== 'undefined' && !periodId) {
      try {
        localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(normalized))
      } catch { }
    }

    // Always sort winners in standard order: Juara 1, Juara 2, Juara 3, Juara Harapan 1, Juara Harapan 2
    return [...normalized].sort((a, b) => {
      const rankA = getAwardRank(a?.award)
      const rankB = getAwardRank(b?.award)
      if (rankA !== rankB) return rankA - rankB
      const catA = (a?.category || a?.jenjang || '').toLowerCase()
      const catB = (b?.category || b?.jenjang || '').toLowerCase()
      if (catA !== catB) return catA.localeCompare(catB)
      return (b?.score ?? 0) - (a?.score ?? 0)
    })
  }

  saveWinner(winner: Omit<PeriodWinner, 'id' | 'created_at'> & { id?: string }): PeriodWinner {
    if (typeof window === 'undefined') {
      return { ...winner, id: winner.id || 'tmp', created_at: new Date().toISOString() } as PeriodWinner
    }
    this.ensureWinnersMigrated()

    const list = this.getWinners() // gets all winners across all periods
    const now = new Date().toISOString()
    const normalizedCategory = normalizeCategoryName(winner.category)
    const isLegacy = isPeriodLegacyYear(winner.period_id)
    const sanitizedJenjang = isLegacy ? undefined : winner.jenjang

    // Deduplicate by (period_id, student_name, campus, jenjang/category) when id is not explicitly provided
    let resolvedId = winner.id
    if (!resolvedId) {
      const normName = (winner.student_name || '').toLowerCase().trim()
      const normCampus = (winner.campus || '').toLowerCase().trim()
      const normScope = (isLegacy ? normalizedCategory : (sanitizedJenjang || '')).toLowerCase().trim()
      const duplicateMatch = list.find(
        (w) =>
          w.period_id === winner.period_id &&
          (w.student_name || '').toLowerCase().trim() === normName &&
          (w.campus || '').toLowerCase().trim() === normCampus &&
          ((isLegacy ? normalizeCategoryName(w.category) : (w.jenjang || '')).toLowerCase().trim() === normScope)
      )
      if (duplicateMatch) {
        resolvedId = duplicateMatch.id
      }
    }

    const id = resolvedId || `win-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    const existingIdx = list.findIndex((w) => w.id === id)
    let saved: PeriodWinner

    if (existingIdx >= 0) {
      saved = {
        ...list[existingIdx],
        ...winner,
        id,
        category: normalizedCategory,
        jenjang: sanitizedJenjang,
      }
      list[existingIdx] = saved
    } else {
      saved = {
        ...winner,
        id,
        category: normalizedCategory,
        jenjang: sanitizedJenjang,
        created_at: now,
      }
      list.unshift(saved)
    }

    // If previously marked deleted, unmark it
    removeDeletedWinnerId(id)

    localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(list))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ogsoreg_winners_updated'))
    }
    if (isSupabaseConfigured()) {
      const wRow = {
        id: saved.id,
        period_id: saved.period_id,
        student_id: saved.nisn_username || null,
        student_name: saved.student_name,
        campus: saved.campus,
        category: saved.category,
        award: saved.award,
        rank: getAwardRank(saved.award),
        score: saved.score ?? null,
        notes: JSON.stringify({
          jenjang: saved.jenjang,
          certificate_id: saved.certificate_id,
          nisn_username: saved.nisn_username,
        }),
        updated_at: new Date().toISOString(),
      }
      if (cloudCircuitBreaker.canExecuteQuery()) {
        supabase.from('competition_winners').upsert(wRow).then(({ error }) => {
          if (error) {
            if (cloudCircuitBreaker.isQuotaRestrictionError(error)) cloudCircuitBreaker.recordError(error)
            console.warn('[ParticipantPeriodService] Direct winner upsert warning:', error.message)
          }
        })
      }
    }
    return saved
  }

  deleteWinner(id: string): boolean {
    if (typeof window === 'undefined') return true
    this.ensureWinnersMigrated()
    addDeletedWinnerIds([id])
    cloudSyncService.saveCloudSetting('deleted_winner_ids', Array.from(getDeletedWinnerIds())).catch(() => { })

    const list = this.getWinners().filter((w) => w.id !== id)
    localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(list))
    window.dispatchEvent(new CustomEvent('ogsoreg_winners_updated'))
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      supabase.from('competition_winners').delete().eq('id', id).then(({ error }) => {
        if (error) {
          if (cloudCircuitBreaker.isQuotaRestrictionError(error)) cloudCircuitBreaker.recordError(error)
          console.warn('[ParticipantPeriodService] Direct winner delete warning:', error.message)
        }
      })
    }
    return true
  }

  deleteMultipleWinners(ids: string[]): boolean {
    if (typeof window === 'undefined') return true
    this.ensureWinnersMigrated()
    addDeletedWinnerIds(ids)
    cloudSyncService.saveCloudSetting('deleted_winner_ids', Array.from(getDeletedWinnerIds())).catch(() => { })

    const idSet = new Set(ids)
    const list = this.getWinners().filter((w) => !idSet.has(w.id))
    localStorage.setItem(WINNERS_STORAGE_KEY, JSON.stringify(list))
    window.dispatchEvent(new CustomEvent('ogsoreg_winners_updated'))
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      supabase.from('competition_winners').delete().in('id', ids).then(({ error }) => {
        if (error) {
          if (cloudCircuitBreaker.isQuotaRestrictionError(error)) cloudCircuitBreaker.recordError(error)
          console.warn('[ParticipantPeriodService] Direct bulk winner delete warning:', error.message)
        }
      })
    }
    return true
  }

  // One-time migration for certificates
  private ensureCertsMigrated(): void {
    if (typeof window === 'undefined') return
    const isMigrated = localStorage.getItem(CERTS_MIGRATED_FLAG) === 'true'
    if (isMigrated) return

    const combinedMap = new Map<string, PeriodCertificate>()
    const deletedSet = getDeletedCertIds()
    const PREV_CERT_KEYS = [
      'ogsoreg_period_certs_v5',
      'ogsoreg_period_certs_v4',
      'ogsoreg_period_certs_v3',
      'ogsoreg_period_certs_v2',
      'ogsoreg_period_certs_v1',
    ]

    for (const key of PREV_CERT_KEYS) {
      const raw = localStorage.getItem(key)
      if (raw) {
        try {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              if (item && item.id && !combinedMap.has(item.id) && !deletedSet.has(item.id)) {
                combinedMap.set(item.id, item)
              }
            }
          }
        } catch { }
      }
    }

    addDeletedCertIds([
      'cert-part-2026-01',
      'cert-part-2026-02',
      'cert-part-2026-03',
    ])

    const list = Array.from(combinedMap.values()).filter((c) => {
      if (!c) return false
      return !isInvalidCert(c) && !deletedSet.has(c.id)
    })

    localStorage.setItem(CERTIFICATES_STORAGE_KEY, JSON.stringify(list))
    localStorage.setItem(CERTS_MIGRATED_FLAG, 'true')
  }

  // Certificates
  getCertificates(periodId?: string, type?: 'winner' | 'participant'): PeriodCertificate[] {
    if (typeof window === 'undefined') {
      return []
    }
    this.ensureCertsMigrated()

    const deletedSet = getDeletedCertIds()
    let list: PeriodCertificate[] = []

    try {
      const raw = localStorage.getItem(CERTIFICATES_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          const originalLen = parsed.length
          list = parsed.filter((c) => c && c.id && !deletedSet.has(c.id) && !isInvalidCert(c))
          // Auto-persist pruned list if any invalid or unstarted 2026 participant certs were present
          if (list.length !== originalLen) {
            localStorage.setItem(CERTIFICATES_STORAGE_KEY, JSON.stringify(list))
          }
        }
      }
    } catch {
      list = []
    }

    if (periodId) {
      list = list.filter((c) => c && c.period_id === periodId)
    }
    if (type) {
      list = list.filter((c) => c && c.certificate_type === type)
    }

    return list.map((c) => {
      const isLegacy = isPeriodLegacyYear(c.period_id)
      return {
        ...c,
        jenjang: isLegacy ? undefined : c.jenjang,
      }
    })
  }

  getCertificateById(id: string): PeriodCertificate | null {
    const list = this.getCertificates()
    return list.find((c) => c.id === id || c.certificate_number === id || c.verification_code === id) || null
  }

  saveCertificate(cert: Omit<PeriodCertificate, 'id' | 'created_at'> & { id?: string }): PeriodCertificate {
    const list = this.getCertificates()
    const id = cert.id || `cert-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    const now = new Date().toISOString()
    const isLegacy = isPeriodLegacyYear(cert.period_id)
    const sanitizedJenjang = isLegacy ? undefined : cert.jenjang

    const existingIdx = list.findIndex((c) => c.id === id)
    let saved: PeriodCertificate

    if (existingIdx >= 0) {
      saved = {
        ...list[existingIdx],
        ...cert,
        id,
        jenjang: sanitizedJenjang,
      }
      list[existingIdx] = saved
    } else {
      saved = {
        ...cert,
        id,
        jenjang: sanitizedJenjang,
        created_at: now,
      }
      list.unshift(saved)
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(CERTIFICATES_STORAGE_KEY, JSON.stringify(list))
      window.dispatchEvent(new CustomEvent('ogsoreg_certificates_updated'))
    }
    cloudSyncService.saveCloudSetting('competition_certificates', list)
    return saved
  }

  deleteCertificate(id: string): boolean {
    if (typeof window === 'undefined') return true
    this.ensureCertsMigrated()
    addDeletedCertIds([id])
    cloudSyncService.saveCloudSetting('deleted_cert_ids', Array.from(getDeletedCertIds())).catch(() => { })

    const list = this.getCertificates().filter((c) => c.id !== id)
    localStorage.setItem(CERTIFICATES_STORAGE_KEY, JSON.stringify(list))
    window.dispatchEvent(new CustomEvent('ogsoreg_certificates_updated'))
    cloudSyncService.saveCloudSetting('competition_certificates', list)
    if (isSupabaseConfigured()) {
      supabase.from('competition_certificates').delete().eq('id', id).then(() => { })
    }
    return true
  }
}

export const participantPeriodService = new ParticipantPeriodService()
