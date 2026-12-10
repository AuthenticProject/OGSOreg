import React, { useState, useEffect, useMemo } from 'react'
import { Trophy, Calendar } from 'lucide-react'
import {
  participantPeriodService,
  type CompetitionPeriod,
  type PeriodWinner,
  type WinnerRevealStatus,
} from '../../services/participantPeriodService'
import { winnerPublicationService } from '../../services/winnerPublicationService'
import { WinnerRevealBoard } from '../winners/WinnerRevealBoard'

export const PublicWinnerRevealSection: React.FC = () => {
  const [periods, setPeriods] = useState<CompetitionPeriod[]>(() =>
    participantPeriodService.getPeriods()
  )
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(() => {
    const list = participantPeriodService.getPeriods()
    const active = list.find((p) => p.status === 'active' && p.is_published !== false)
    return active ? active.id : list[0]?.id || 'period-ogso-2026'
  })

  const [revealStatus, setRevealStatus] = useState<WinnerRevealStatus>('LOCKED')
  const [winners, setWinners] = useState<PeriodWinner[]>([])

  const selectedPeriod = useMemo(
    () => periods.find((p) => p.id === selectedPeriodId) || periods[0],
    [periods, selectedPeriodId]
  )

  const loadWinners = async (pid: string) => {
    const res = await winnerPublicationService.getPublicWinners(pid)
    setRevealStatus(res.status)
    setWinners(res.winners)
  }

  useEffect(() => {
    participantPeriodService.syncFromCloud(true).catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedPeriodId) return
    loadWinners(selectedPeriodId).catch(() => {})
  }, [selectedPeriodId])

  useEffect(() => {
    const handleSync = () => {
      setPeriods(participantPeriodService.getPeriods())
      if (selectedPeriodId) {
        loadWinners(selectedPeriodId).catch(() => {})
      }
    }

    window.addEventListener('ogsoreg_periods_updated', handleSync)
    window.addEventListener('ogsoreg_winners_updated', handleSync)
    window.addEventListener('ogsoreg_winner_publication_updated', handleSync)

    return () => {
      window.removeEventListener('ogsoreg_periods_updated', handleSync)
      window.removeEventListener('ogsoreg_winners_updated', handleSync)
      window.removeEventListener('ogsoreg_winner_publication_updated', handleSync)
    }
  }, [selectedPeriodId])

  const visiblePeriods = useMemo(
    () => periods.filter((p) => p.is_published !== false),
    [periods]
  )

  return (
    <section
      id="pengumuman-pemenang"
      className="py-16 sm:py-24 bg-gradient-to-b from-[#071812] via-[#0C241B] to-[#091C15] text-white border-b border-emerald-900/50 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-10">
        {/* Section Header + Period Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/90 border border-[#C6A45B]/40 text-xs font-bold text-[#DCC78F] uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5 text-[#DCC78F]" />
              <span>Pengumuman Resmi Pemenang OGSO</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              Daftar Pemenang &amp; Peraih Medali {selectedPeriod?.name || 'OGSO'}
            </h2>

            <p className="text-xs sm:text-sm text-emerald-100/75 leading-relaxed">
              Pengumuman resmi peraih medali Gold, Silver, Bronze, serta Juara Harapan 1 &amp; 2 yang telah diverifikasi oleh Panitia Pusat OGSO.
            </p>
          </div>

          {visiblePeriods.length > 0 && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-950/80 border border-emerald-500/30 self-start md:self-auto">
              <Calendar className="w-4 h-4 text-[#DCC78F]" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200/80">
                Periode:
              </span>
              <select
                value={selectedPeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                className="bg-transparent text-xs font-extrabold text-white focus:outline-none cursor-pointer"
                aria-label="Pilih Periode Pengumuman Pemenang"
              >
                {visiblePeriods.map((p) => (
                  <option key={p.id} value={p.id} className="text-slate-900">
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <WinnerRevealBoard
          periodName={selectedPeriod?.name || 'OGSO 2026'}
          periodYear={Number(selectedPeriod?.year) || 2026}
          revealStatus={revealStatus}
          winners={winners}
          variant="dark"
        />
      </div>
    </section>
  )
}
