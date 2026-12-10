import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { cloudCircuitBreaker } from './supabase/cloudCircuitBreaker'
import { cloudSyncService } from './supabase/cloudSyncService'
import {
  participantPeriodService,
  getAwardRank,
  type PeriodWinner,
  type WinnerRevealStatus,
} from './participantPeriodService'
import type { AppUserProfile } from '../types/auth'

export interface WinnerPublicationAuditLog {
  id: string
  period_id: string
  action: 'LOCK' | 'UNLOCK'
  previous_status: WinnerRevealStatus
  new_status: WinnerRevealStatus
  actor_username: string
  actor_email?: string | null
  actor_role: string
  reason?: string | null
  created_at: string
}

const AUDIT_STORAGE_KEY = 'ogsoreg_winner_pub_audit_v1'

function readLocalAuditLogs(): WinnerPublicationAuditLog[] {
  if (typeof window === 'undefined' || !window.localStorage) return []
  try {
    const raw = window.localStorage.getItem(AUDIT_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveLocalAuditLog(entry: WinnerPublicationAuditLog): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    const existing = readLocalAuditLogs()
    const next = [entry, ...existing.filter((e) => e.id !== entry.id)].slice(0, 200)
    window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors
  }
}

export function isChampionAward(award?: string | null): boolean {
  if (!award) return false
  const clean = award.trim().toLowerCase()
  if (clean === 'lolos final' || clean === 'finalis' || clean === 'peserta') return false
  return true
}

class WinnerPublicationService {
  /**
   * Returns current reveal status for a period. Defaults strictly to LOCKED.
   */
  public getPeriodRevealStatus(periodId: string): WinnerRevealStatus {
    const period = participantPeriodService.getPeriodById(periodId)
    return period?.winner_reveal_status === 'UNLOCKED' ? 'UNLOCKED' : 'LOCKED'
  }

  /**
   * SUPER_ADMIN-only operation to LOCK or UNLOCK winner announcements for a period.
   * Enforces role check on client AND on server via Supabase SECURITY DEFINER RPC.
   */
  public async setPeriodRevealStatus(params: {
    periodId: string
    newStatus: WinnerRevealStatus
    actorProfile: AppUserProfile | null
    reason?: string
  }): Promise<{ success: boolean; error?: string; auditLog?: WinnerPublicationAuditLog }> {
    const { periodId, newStatus, actorProfile, reason } = params

    // 1. Strict role check (defense in depth — DB RPC also enforces is_current_user_super_admin())
    if (!actorProfile || actorProfile.role !== 'super_admin') {
      return {
        success: false,
        error: 'AKSES DITOLAK: Hanya SUPER_ADMIN yang berwenang mengunci atau membuka pengumuman pemenang.',
      }
    }

    const period = participantPeriodService.getPeriodById(periodId)
    if (!period) {
      return {
        success: false,
        error: 'Periode OGSO tidak ditemukan.',
      }
    }

    const previousStatus: WinnerRevealStatus =
      period.winner_reveal_status === 'UNLOCKED' ? 'UNLOCKED' : 'LOCKED'
    const action: 'LOCK' | 'UNLOCK' = newStatus === 'UNLOCKED' ? 'UNLOCK' : 'LOCK'
    const now = new Date().toISOString()

    // 2. Server-side RPC enforcement when Supabase session is active
    let serverAuditId: string | null = null
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        if (sessionData?.session?.user) {
          const { data: rpcData, error: rpcError } = await supabase.rpc(
            'set_period_winner_reveal_status',
            {
              p_period_id: periodId,
              p_new_status: newStatus,
              p_reason: reason?.trim() || null,
            }
          )

          if (rpcError) {
            if (cloudCircuitBreaker.isQuotaRestrictionError(rpcError)) {
              cloudCircuitBreaker.recordError(rpcError)
            }
            return {
              success: false,
              error: rpcError.message || 'Gagal memperbarui status publikasi di server.',
            }
          }

          if (rpcData && typeof rpcData === 'object' && 'audit_id' in rpcData) {
            serverAuditId = String((rpcData as { audit_id?: string }).audit_id || '')
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Gagal menghubungi server Supabase.'
        return { success: false, error: msg }
      }
    }

    // 3. Update local period state, sync reveal status map to cloud, and emit events
    participantPeriodService.savePeriod({
      ...period,
      winner_reveal_status: newStatus,
      publish_champions: newStatus === 'UNLOCKED',
      winner_unlocked_at: newStatus === 'UNLOCKED' ? now : period.winner_unlocked_at,
      winner_unlocked_by: newStatus === 'UNLOCKED' ? actorProfile.username : period.winner_unlocked_by,
      winner_locked_at: newStatus === 'LOCKED' ? now : period.winner_locked_at,
      winner_locked_by: newStatus === 'LOCKED' ? actorProfile.username : period.winner_locked_by,
    })

    // Sync per-period reveal status map across all devices (safe metadata only, never winner names)
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const existingMap = await cloudSyncService.getCloudSetting<Record<string, WinnerRevealStatus>>(
          'winner_reveal_statuses',
          {}
        )
        const nextMap: Record<string, WinnerRevealStatus> = {
          ...(existingMap && typeof existingMap === 'object' ? existingMap : {}),
          [periodId]: newStatus,
        }
        await cloudSyncService.saveCloudSetting('winner_reveal_statuses', nextMap)
      } catch {
        // Non-blocking
      }
    }

    const auditEntry: WinnerPublicationAuditLog = {
      id: serverAuditId || `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      period_id: periodId,
      action,
      previous_status: previousStatus,
      new_status: newStatus,
      actor_username: actorProfile.username,
      actor_email: actorProfile.email,
      actor_role: actorProfile.role,
      reason: reason?.trim() || null,
      created_at: now,
    }
    saveLocalAuditLog(auditEntry)

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ogsoreg_winner_publication_updated', { detail: auditEntry }))
    }

    return {
      success: true,
      auditLog: auditEntry,
    }
  }

  /**
   * Fetches audit logs for Super Admin inspection.
   */
  public async getAuditLogs(periodId?: string): Promise<WinnerPublicationAuditLog[]> {
    const localLogs = readLocalAuditLogs()
    let cloudLogs: WinnerPublicationAuditLog[] = []

    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        if (sessionData?.session?.user) {
          let query = supabase
            .from('winner_publication_audit_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100)

          if (periodId) {
            query = query.eq('period_id', periodId)
          }

          const { data, error } = await query
          if (!error && Array.isArray(data)) {
            cloudLogs = data as WinnerPublicationAuditLog[]
          }
        }
      } catch {
        // Fallback to local logs
      }
    }

    const mergedMap = new Map<string, WinnerPublicationAuditLog>()
    ;[...cloudLogs, ...localLogs].forEach((log) => {
      if (!log || !log.id) return
      if (periodId && log.period_id !== periodId) return
      if (!mergedMap.has(log.id)) {
        mergedMap.set(log.id, log)
      }
    })

    return Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
  }

  /**
   * Public-safe winner retrieval.
   * Strictly checks period status first: if LOCKED, NEVER returns any winner data.
   */
  public async getPublicWinners(periodId: string): Promise<{
    status: WinnerRevealStatus
    winners: PeriodWinner[]
  }> {
    let revealStatus: WinnerRevealStatus = this.getPeriodRevealStatus(periodId)

    // Verify authoritative status from Supabase when configured
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const [{ data: periodRow, error }, cloudStatuses] = await Promise.all([
          supabase
            .from('competition_periods')
            .select('id, winner_reveal_status')
            .eq('id', periodId)
            .maybeSingle(),
          cloudSyncService.getCloudSetting<Record<string, WinnerRevealStatus>>(
            'winner_reveal_statuses',
            {}
          ),
        ])

        if (cloudStatuses && (cloudStatuses[periodId] === 'UNLOCKED' || cloudStatuses[periodId] === 'LOCKED')) {
          revealStatus = cloudStatuses[periodId]
        } else if (!error && periodRow && (periodRow.winner_reveal_status === 'UNLOCKED' || periodRow.winner_reveal_status === 'LOCKED')) {
          revealStatus = periodRow.winner_reveal_status
        }
      } catch {
        // Keep local status on transient network failure
      }
    }

    // CRITICAL: Never return winner names when LOCKED
    if (revealStatus !== 'UNLOCKED') {
      return {
        status: 'LOCKED',
        winners: [],
      }
    }

    // Fetch via public-safe RPC (or direct RLS-protected table query) when Supabase is configured
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const { data: rpcWinners, error } = await supabase.rpc('get_public_period_winners', {
          p_period_id: periodId,
        })
        if (!error && Array.isArray(rpcWinners) && rpcWinners.length > 0) {
          const mapped: PeriodWinner[] = rpcWinners
            .filter((w: { award?: string }) => isChampionAward(w.award))
            .map((w: any) => ({
              id: w.id,
              period_id: w.period_id,
              student_name: w.student_name,
              nisn_username: '', // Sanitized for public
              campus: w.campus,
              jenjang: w.jenjang || undefined,
              award: w.award,
              category: w.category,
              score: w.score !== null && w.score !== undefined ? Number(w.score) : undefined,
              created_at: w.created_at,
            }))
            .sort((a, b) => getAwardRank(a.award) - getAwardRank(b.award))

          return {
            status: 'UNLOCKED',
            winners: mapped,
          }
        }
      } catch {
        // Fallback below
      }

      // Direct table fallback (for unlocked periods across all devices)
      try {
        const periodObj = participantPeriodService.getPeriodById(periodId)
        const allowedPeriodIds = new Set<string>([periodId])
        if (periodId.startsWith('period-')) {
          allowedPeriodIds.add(periodId.replace('period-', ''))
        } else {
          allowedPeriodIds.add(`period-${periodId}`)
        }
        if (periodObj?.slug) allowedPeriodIds.add(periodObj.slug)

        const { data: dbWinners, error: dbErr } = await supabase
          .from('competition_winners')
          .select('*')
          .in('period_id', Array.from(allowedPeriodIds))

        if (!dbErr && Array.isArray(dbWinners) && dbWinners.length > 0) {
          const mapped: PeriodWinner[] = dbWinners
            .filter((w: { award?: string }) => isChampionAward(w.award))
            .map((w: any) => {
              let extra: any = {}
              try {
                extra = w.notes ? JSON.parse(w.notes) : {}
              } catch { }
              return {
                id: w.id,
                period_id: w.period_id,
                student_name: w.student_name,
                nisn_username: '', // Sanitized for public
                campus: w.campus,
                jenjang: extra.jenjang || undefined,
                award: w.award,
                category: w.category,
                score: w.score !== null && w.score !== undefined ? Number(w.score) : undefined,
                created_at: w.created_at,
              }
            })
            .sort((a, b) => getAwardRank(a.award) - getAwardRank(b.award))

          return {
            status: 'UNLOCKED',
            winners: mapped,
          }
        }
      } catch {
        // Fallback below
      }
    }

    // Offline / local preview fallback (only when UNLOCKED)
    const localWinners = participantPeriodService
      .getWinners(periodId)
      .filter((w) => isChampionAward(w.award))
      .map((w) => ({
        ...w,
        nisn_username: '', // Sanitize username/NISN for public display
      }))

    return {
      status: 'UNLOCKED',
      winners: localWinners,
    }
  }
}

export const winnerPublicationService = new WinnerPublicationService()
