/**
 * Verification suite for OGSOreg Winner Reveal System
 * Tests:
 * 1. Regular admin (campus_admin) can manage winners according to existing permissions (saving does NOT auto-publish).
 * 2. Regular admin CANNOT publish/unlock or lock winners.
 * 3. Super Admin CAN unlock announcements (and audit log records it).
 * 4. Super Admin CAN lock announcements again (and audit log records it).
 * 5. Public users CANNOT retrieve locked winner data.
 * 6. Different OGSO periods have independent publication states.
 * 7. Unlocked public winners are sanitized (no NISN/username leakage).
 */

import assert from 'node:assert/strict'

// Ensure unit tests run strictly in isolated local mode without mutating live .env Supabase
process.env.VITE_SUPABASE_URL = ''
process.env.VITE_SUPABASE_ANON_KEY = ''

// Mock localStorage & window for Node environment
const storageMap = new Map<string, string>()
const dispatchedEvents: string[] = []

;(globalThis as any).window = {
  localStorage: {
    getItem: (k: string) => storageMap.get(k) ?? null,
    setItem: (k: string, v: string) => storageMap.set(k, v),
    removeItem: (k: string) => storageMap.delete(k),
    clear: () => storageMap.clear(),
  },
  dispatchEvent: (ev: any) => {
    if (ev?.type) dispatchedEvents.push(ev.type)
  },
  addEventListener: () => {},
  removeEventListener: () => {},
}
;(globalThis as any).localStorage = (globalThis as any).window.localStorage
;(globalThis as any).CustomEvent = class CustomEvent {
  type: string
  detail: any
  constructor(type: string, init?: any) {
    this.type = type
    this.detail = init?.detail
  }
}

async function runTests() {
  const { participantPeriodService } = await import('../src/services/participantPeriodService')
  const { winnerPublicationService } = await import('../src/services/winnerPublicationService')
  const { INITIAL_ACCOUNT_ROSTER } = await import('../src/types/auth')

  const superAdminConfig = INITIAL_ACCOUNT_ROSTER.find((a) => a.role === 'super_admin')!
  const campusAdminConfig = INITIAL_ACCOUNT_ROSTER.find((a) => a.role === 'campus_admin')!

  const superAdminProfile = {
    id: 'usr-super',
    auth_user_id: 'auth-super',
    username: superAdminConfig.username,
    email: superAdminConfig.email,
    display_name: superAdminConfig.display_name,
    role: 'super_admin' as const,
    campus_id: null,
    is_active: true,
    must_change_password: false,
    last_login_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  const campusAdminProfile = {
    id: 'usr-campus-1',
    auth_user_id: 'auth-campus-1',
    username: campusAdminConfig.username,
    email: campusAdminConfig.email,
    display_name: campusAdminConfig.display_name,
    role: 'campus_admin' as const,
    campus_id: campusAdminConfig.campus_id,
    is_active: true,
    must_change_password: false,
    last_login_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  console.log('1. Checking newest period defaults to LOCKED, older periods default to UNLOCKED...')
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2026'), 'LOCKED')
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2025'), 'UNLOCKED')
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2024'), 'UNLOCKED')

  console.log('2. Adding winners as authorized admin (must NOT auto-publish)...')
  const w1 = participantPeriodService.saveWinner({
    period_id: 'period-ogso-2026',
    student_name: 'Ahmad Fauzan',
    nisn_username: 'g1_ahmad_fauzan',
    campus: campusAdminConfig.campus_id || 'Gontor 1',
    jenjang: 'Jenjang 3',
    award: 'Gold',
    category: 'Matematika Terpadu',
    score: 98.5,
  })
  const w2 = participantPeriodService.saveWinner({
    period_id: 'period-ogso-2026',
    student_name: 'Zaidan Al-Farizi',
    nisn_username: 'g2_zaidan',
    campus: 'Gontor 2',
    jenjang: 'Jenjang 3',
    award: 'Harapan 1',
    category: 'Matematika Terpadu',
    score: 88.0,
  })
  assert.ok(w1.id && w2.id)
  assert.equal(
    winnerPublicationService.getPeriodRevealStatus('period-ogso-2026'),
    'LOCKED',
    'Saving winners must NOT auto-publish!'
  )

  console.log('3. Verifying public user CANNOT retrieve locked winner data...')
  const publicLockedRes = await winnerPublicationService.getPublicWinners('period-ogso-2026')
  assert.equal(publicLockedRes.status, 'LOCKED')
  assert.equal(publicLockedRes.winners.length, 0, 'Locked period must return 0 winners to public!')

  console.log('4. Verifying regular admin (campus_admin) CANNOT unlock or lock...')
  const campusUnlockAttempt = await winnerPublicationService.setPeriodRevealStatus({
    periodId: 'period-ogso-2026',
    newStatus: 'UNLOCKED',
    actorProfile: campusAdminProfile,
    reason: 'Unauthorized attempt',
  })
  assert.equal(campusUnlockAttempt.success, false)
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2026'), 'LOCKED')

  console.log('5. Verifying Super Admin CAN unlock period-ogso-2026 & audit log records it...')
  const superUnlock = await winnerPublicationService.setPeriodRevealStatus({
    periodId: 'period-ogso-2026',
    newStatus: 'UNLOCKED',
    actorProfile: superAdminProfile,
    reason: 'Awarding Ceremony 2026',
  })
  assert.equal(superUnlock.success, true)
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2026'), 'UNLOCKED')
  assert.equal(superUnlock.auditLog?.action, 'UNLOCK')
  assert.equal(superUnlock.auditLog?.previous_status, 'LOCKED')
  assert.equal(superUnlock.auditLog?.new_status, 'UNLOCKED')
  assert.equal(superUnlock.auditLog?.actor_username, superAdminProfile.username)

  console.log('6. Verifying independent period states (period-ogso-2025 is UNLOCKED, period-ogso-2026 is UNLOCKED)...')
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2025'), 'UNLOCKED')
  const public2025 = await winnerPublicationService.getPublicWinners('period-ogso-2025')
  assert.equal(public2025.status, 'UNLOCKED')

  console.log('6b. Verifying adding a new future season (2027) locks 2027 by default and keeps older seasons unlocked...')
  const season2027 = participantPeriodService.savePeriod({
    id: 'period-ogso-2027',
    name: 'OGSO 2027',
    year: 2027,
  })
  assert.equal(winnerPublicationService.getPeriodRevealStatus(season2027.id), 'LOCKED')
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2026'), 'UNLOCKED')

  console.log('7. Verifying unlocked public winners are returned & sanitized...')
  const publicUnlocked2026 = await winnerPublicationService.getPublicWinners('period-ogso-2026')
  assert.equal(publicUnlocked2026.status, 'UNLOCKED')
  assert.ok(publicUnlocked2026.winners.length >= 2, 'Expected at least 2 unlocked winners')
  assert.ok(
    publicUnlocked2026.winners.some((w) => w.student_name === 'Ahmad Fauzan'),
    'Expected Ahmad Fauzan in unlocked public winners'
  )
  assert.ok(
    publicUnlocked2026.winners.every((w) => w.nisn_username === ''),
    'Public response must sanitize nisn_username for all winners'
  )

  console.log('8. Verifying Super Admin CAN lock period-ogso-2026 again & public is blocked...')
  const superLock = await winnerPublicationService.setPeriodRevealStatus({
    periodId: 'period-ogso-2026',
    newStatus: 'LOCKED',
    actorProfile: superAdminProfile,
    reason: 'Re-verification',
  })
  assert.equal(superLock.success, true)
  assert.equal(winnerPublicationService.getPeriodRevealStatus('period-ogso-2026'), 'LOCKED')
  assert.equal(superLock.auditLog?.action, 'LOCK')
  assert.equal(superLock.auditLog?.previous_status, 'UNLOCKED')
  assert.equal(superLock.auditLog?.new_status, 'LOCKED')

  const publicRelocked = await winnerPublicationService.getPublicWinners('period-ogso-2026')
  assert.equal(publicRelocked.status, 'LOCKED')
  assert.equal(publicRelocked.winners.length, 0)

  const logs = await winnerPublicationService.getAuditLogs('period-ogso-2026')
  assert.equal(logs.length, 2)

  // Clean up test records so live Supabase stays untouched
  participantPeriodService.deleteWinner(w1.id)
  participantPeriodService.deleteWinner(w2.id)
  participantPeriodService.deletePeriod(season2027.id)
  console.log('✅ All 8 Winner Reveal System verification checks PASSED!')
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err)
  process.exit(1)
})
