import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Trophy,
  ArrowLeft,
  Calendar,
  RefreshCw,
} from 'lucide-react'
import {
  participantPeriodService,
  type CompetitionPeriod,
  type PeriodWinner,
  type WinnerRevealStatus,
} from '../../services/participantPeriodService'
import { winnerPublicationService } from '../../services/winnerPublicationService'
import { WinnerRevealBoard } from '../../components/winners/WinnerRevealBoard'

export const PublicPeriodDetailPage: React.FC = () => {
  const { periodId } = useParams<{ periodId: string }>()

  const [period, setPeriod] = useState<CompetitionPeriod | null>(() =>
    periodId ? participantPeriodService.getPeriodById(periodId) : null
  )
  const [revealStatus, setRevealStatus] = useState<WinnerRevealStatus>('LOCKED')
  const [winners, setWinners] = useState<PeriodWinner[]>([])
  const [isSyncing, setIsSyncing] = useState(true)

  useEffect(() => {
    if (!periodId) return
    let isMounted = true

    const loadData = async () => {
      const p = participantPeriodService.getPeriodById(periodId)
      if (!isMounted) return
      setPeriod(p)

      const res = await winnerPublicationService.getPublicWinners(periodId)
      if (!isMounted) return
      setRevealStatus(res.status)
      setWinners(res.winners)
    }

    setIsSyncing(true)
    participantPeriodService
      .syncFromCloud(true)
      .catch(() => {})
      .finally(() => {
        loadData().finally(() => {
          if (isMounted) setIsSyncing(false)
        })
      })

    const handleRefresh = () => {
      loadData().catch(() => {})
    }

    window.addEventListener('ogsoreg_winners_updated', handleRefresh)
    window.addEventListener('ogsoreg_periods_updated', handleRefresh)
    window.addEventListener('ogsoreg_winner_publication_updated', handleRefresh)

    return () => {
      isMounted = false
      window.removeEventListener('ogsoreg_winners_updated', handleRefresh)
      window.removeEventListener('ogsoreg_periods_updated', handleRefresh)
      window.removeEventListener('ogsoreg_winner_publication_updated', handleRefresh)
    }
  }, [periodId])

  if (!period) {
    if (isSyncing) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center py-20 px-4 text-center">
          <RefreshCw className="w-10 h-10 text-emerald-600 animate-spin mb-4" />
          <h2 className="text-lg font-bold text-[#0C241B]">Menyinkronkan Data Juara...</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md">
            Mengunduh arsip periode dan status pengumuman resmi dari Cloud Supabase
          </p>
        </div>
      )
    }

    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center py-20 px-4 text-center">
        <Trophy className="w-12 h-12 text-slate-300 mb-4" />
        <h2 className="text-xl font-bold text-[#0C241B]">Periode Tidak Ditemukan</h2>
        <p className="text-xs text-slate-500 mt-1 max-w-md">
          Periode yang Anda cari tidak tersedia atau belum dipublikasikan oleh Panitia Pusat OGSO.
        </p>
        <Link
          to="/participant"
          className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-[#166534] text-white rounded-xl text-xs font-semibold shadow-xs"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Periode</span>
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full bg-[#F5F8F4] text-[#0C241B] py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Back Link */}
        <div>
          <Link
            to="/participant"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Daftar Periode</span>
          </Link>
        </div>

        {/* Period Banner Header */}
        <div className="p-8 sm:p-10 rounded-3xl bg-white border border-emerald-900/10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-white bg-[#166534] px-3 py-1 rounded-full">
              {revealStatus === 'UNLOCKED' ? 'Hasil Resmi Terbit' : 'Menunggu Pengumuman Resmi'}
            </span>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <Calendar className="w-4 h-4 text-[#166534]" />
              <span>Tahun Pelaksanaan: {period.year}</span>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0C241B]">
            Daftar Juara &amp; Pemenang {period.name}
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
            {period.description ||
              `Pengumuman pemenang resmi Inter-Campus Online Gontor Science Olympiad Tahun ${period.year}.`}
          </p>
        </div>

        {/* Winner Reveal Board (Handles LOCKED vs UNLOCKED securely) */}
        <WinnerRevealBoard
          periodName={period.name}
          periodYear={period.year}
          revealStatus={revealStatus}
          winners={winners}
          variant="light"
        />
      </div>
    </div>
  )
}
