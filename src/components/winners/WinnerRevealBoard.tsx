import React, { useMemo, useState } from 'react'
import {
  Trophy,
  Award,
  Medal,
  Lock,
  Sparkles,
  Building2,
  Search,
  Layers,
  GraduationCap,
} from 'lucide-react'
import {
  getAwardRank,
  normalizeCategoryName,
  type PeriodWinner,
  type WinnerRevealStatus,
} from '../../services/participantPeriodService'
import { cn } from '../../lib/utils'

interface WinnerRevealBoardProps {
  periodName: string
  periodYear: number
  revealStatus: WinnerRevealStatus
  winners: PeriodWinner[]
  isPreview?: boolean
  variant?: 'dark' | 'light'
}

function classifyAwardTier(award?: string): 'gold' | 'silver' | 'bronze' | 'harapan1' | 'harapan2' | 'other' {
  const rank = getAwardRank(award)
  if (rank >= 1 && rank < 2) return 'gold'
  if (rank >= 2 && rank < 3) return 'silver'
  if (rank >= 3 && rank < 4) return 'bronze'
  if (rank === 4) return 'harapan1'
  if (rank === 5) return 'harapan2'
  return 'other'
}

export const WinnerRevealBoard: React.FC<WinnerRevealBoardProps> = ({
  periodName,
  periodYear,
  revealStatus,
  winners,
  isPreview = false,
  variant = 'dark',
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const isLegacyPeriod = Number(periodYear) <= 2025
  const isLocked = revealStatus !== 'UNLOCKED' && !isPreview

  const filterOptions = useMemo(() => {
    const set = new Set<string>()
    winners.forEach((w) => {
      if (isLegacyPeriod) {
        if (w.category) set.add(normalizeCategoryName(w.category))
      } else {
        if (w.jenjang) set.add(w.jenjang)
      }
    })
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [winners, isLegacyPeriod])

  const filteredWinners = useMemo(() => {
    return winners.filter((w) => {
      if (selectedFilter !== 'all') {
        if (isLegacyPeriod) {
          if (normalizeCategoryName(w.category) !== selectedFilter) return false
        } else {
          if (w.jenjang !== selectedFilter) return false
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        return (
          w.student_name.toLowerCase().includes(q) ||
          w.campus.toLowerCase().includes(q) ||
          w.award.toLowerCase().includes(q) ||
          (w.jenjang && w.jenjang.toLowerCase().includes(q)) ||
          (isLegacyPeriod && normalizeCategoryName(w.category).toLowerCase().includes(q))
        )
      }
      return true
    })
  }, [winners, selectedFilter, searchQuery, isLegacyPeriod])

  const groupedTiers = useMemo(() => {
    const gold: PeriodWinner[] = []
    const silver: PeriodWinner[] = []
    const bronze: PeriodWinner[] = []
    const harapan1: PeriodWinner[] = []
    const harapan2: PeriodWinner[] = []

    filteredWinners.forEach((w) => {
      const tier = classifyAwardTier(w.award)
      if (tier === 'gold') gold.push(w)
      else if (tier === 'silver') silver.push(w)
      else if (tier === 'bronze') bronze.push(w)
      else if (tier === 'harapan1') harapan1.push(w)
      else if (tier === 'harapan2') harapan2.push(w)
    })

    return { gold, silver, bronze, harapan1, harapan2 }
  }, [filteredWinners])

  // LOCKED STATE — Elegant Science-Oriented Placeholder
  if (isLocked) {
    return (
      <div
        className={cn(
          'relative rounded-3xl border p-8 sm:p-14 text-center overflow-hidden',
          variant === 'dark'
            ? 'bg-gradient-to-br from-[#0C241B] via-[#102C25] to-[#081913] border-emerald-500/25 text-white shadow-2xl'
            : 'bg-gradient-to-br from-emerald-950 via-[#102C25] to-[#0C241B] border-emerald-800/30 text-white shadow-xl'
        )}
      >
        {/* Subtle Geometric Watermark */}
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#C6A45B]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-[#C6A45B]/15 border border-[#C6A45B]/40 text-[#DCC78F] mx-auto flex items-center justify-center shadow-lg">
            <Lock className="w-7 h-7" />
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-900/70 border border-emerald-500/30 text-[11px] font-bold uppercase tracking-widest text-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-[#DCC78F]" />
            <span>{periodName} • Tahun {periodYear}</span>
          </div>

          <h3 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
            Pengumuman Pemenang Segera Hadir
          </h3>

          <p className="text-sm sm:text-base text-emerald-100/80 leading-relaxed">
            Daftar resmi peraih medali Gold, Silver, Bronze, serta Juara Harapan 1 &amp; 2 sedang dalam tahap verifikasi akhir oleh Dewan Juri dan Panitia Pusat OGSO. Nantikan pengumuman resminya setelah dibuka secara publik.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs text-emerald-200/75">
            <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              Terverifikasi Dewan Juri
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              20 Kampus Gontor
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              Publikasi Terpusat
            </span>
          </div>
        </div>
      </div>
    )
  }

  const isDark = variant === 'dark'

  return (
    <div className="space-y-8">
      {/* Preview Watermark Banner */}
      {isPreview && revealStatus === 'LOCKED' && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              <strong>Mode Pratinjau Internal:</strong> Status periode ini masih <strong>LOCKED</strong>. Data pemenang di bawah ini belum terlihat oleh publik.
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-bold text-[10px] uppercase tracking-wider">
            Preview Only
          </span>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div
        className={cn(
          'flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-4 rounded-2xl border',
          isDark
            ? 'bg-emerald-950/60 border-emerald-500/20'
            : 'bg-white border-emerald-900/10 shadow-xs'
        )}
      >
        <div className="relative flex-1">
          <Search
            className={cn(
              'w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2',
              isDark ? 'text-emerald-300/60' : 'text-slate-400'
            )}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isLegacyPeriod
                ? 'Cari nama pemenang, kampus, atau bidang lomba...'
                : 'Cari nama pemenang, kampus, atau jenjang...'
            }
            className={cn(
              'w-full pl-10 pr-4 py-2 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500',
              isDark
                ? 'bg-[#0C241B] border border-emerald-500/25 text-white placeholder-emerald-200/50'
                : 'bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400'
            )}
          />
        </div>

        <div className="flex items-center gap-2">
          <Layers className={cn('w-4 h-4 shrink-0', isDark ? 'text-[#DCC78F]' : 'text-[#166534]')} />
          <select
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value)}
            className={cn(
              'px-3 py-2 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer',
              isDark
                ? 'bg-[#0C241B] border border-emerald-500/25 text-white'
                : 'bg-slate-50 border border-slate-200 text-slate-800'
            )}
          >
            <option value="all">
              {isLegacyPeriod
                ? `Semua Bidang Lomba (${winners.length})`
                : `Semua Jenjang (${winners.length})`}
            </option>
            {filterOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredWinners.length === 0 ? (
        <div
          className={cn(
            'rounded-3xl border p-10 text-center space-y-2',
            isDark
              ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-100'
              : 'bg-white border-slate-200 text-slate-700'
          )}
        >
          <Trophy className="w-10 h-10 mx-auto opacity-40" />
          <p className="text-sm font-bold">Belum ada data pemenang untuk filter yang dipilih</p>
          <p className="text-xs opacity-70">Coba ubah kata kunci pencarian atau pilih semua bidang lomba.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {/* =============================================================== */}
          {/* 1. PODIUM HIERARCHY: GOLD, SILVER, BRONZE                       */}
          {/* =============================================================== */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className={cn('w-5 h-5', isDark ? 'text-[#DCC78F]' : 'text-amber-600')} />
                <h3 className={cn('text-lg sm:text-xl font-extrabold', isDark ? 'text-white' : 'text-[#0C241B]')}>
                  Peraih Medali Utama (Gold • Silver • Bronze)
                </h3>
              </div>
              <span className={cn('text-xs font-semibold', isDark ? 'text-emerald-200/70' : 'text-slate-500')}>
                {groupedTiers.gold.length + groupedTiers.silver.length + groupedTiers.bronze.length} Pemenang
              </span>
            </div>

            {/* Gold Tier — Highlighted Full-Width / Top Hierarchy */}
            {groupedTiers.gold.length > 0 && (
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-amber-950 text-xs font-black uppercase tracking-wider shadow-sm">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Gold • Juara 1</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {groupedTiers.gold.map((w) => (
                    <WinnerCard key={w.id} winner={w} tier="gold" isDark={isDark} isLegacyPeriod={isLegacyPeriod} />
                  ))}
                </div>
              </div>
            )}

            {/* Silver & Bronze Tiers — Side by Side Columns on Desktop */}
            {(groupedTiers.silver.length > 0 || groupedTiers.bronze.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Silver Tier */}
                {groupedTiers.silver.length > 0 && (
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-slate-200 to-slate-300 text-slate-900 text-xs font-black uppercase tracking-wider shadow-sm">
                      <Medal className="w-3.5 h-3.5" />
                      <span>Silver • Juara 2</span>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {groupedTiers.silver.map((w) => (
                        <WinnerCard key={w.id} winner={w} tier="silver" isDark={isDark} isLegacyPeriod={isLegacyPeriod} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Bronze Tier */}
                {groupedTiers.bronze.length > 0 && (
                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-amber-600 to-orange-700 text-white text-xs font-black uppercase tracking-wider shadow-sm">
                      <Award className="w-3.5 h-3.5" />
                      <span>Bronze • Juara 3</span>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                      {groupedTiers.bronze.map((w) => (
                        <WinnerCard key={w.id} winner={w} tier="bronze" isDark={isDark} isLegacyPeriod={isLegacyPeriod} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* =============================================================== */}
          {/* 2. SEPARATE HARAPAN 1 & HARAPAN 2 SECTIONS                      */}
          {/* =============================================================== */}
          {(groupedTiers.harapan1.length > 0 || groupedTiers.harapan2.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* Harapan 1 Section */}
              <div
                className={cn(
                  'rounded-3xl border p-5 sm:p-6 space-y-4',
                  isDark
                    ? 'bg-emerald-950/50 border-emerald-500/25'
                    : 'bg-white border-emerald-200 shadow-xs'
                )}
              >
                <div className="flex items-center justify-between border-b border-emerald-500/15 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold uppercase tracking-wider">
                      Harapan 1
                    </span>
                    <span className={cn('text-xs font-semibold', isDark ? 'text-emerald-200/80' : 'text-slate-600')}>
                      Penghargaan Finalis I
                    </span>
                  </div>
                  <span className={cn('text-xs font-bold', isDark ? 'text-emerald-300' : 'text-emerald-700')}>
                    {groupedTiers.harapan1.length} Santri
                  </span>
                </div>

                {groupedTiers.harapan1.length === 0 ? (
                  <p className={cn('text-xs py-4 text-center', isDark ? 'text-emerald-200/60' : 'text-slate-400')}>
                    Tidak ada data Harapan 1 pada filter ini.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {groupedTiers.harapan1.map((w) => (
                      <WinnerCard key={w.id} winner={w} tier="harapan1" isDark={isDark} isLegacyPeriod={isLegacyPeriod} compact />
                    ))}
                  </div>
                )}
              </div>

              {/* Harapan 2 Section */}
              <div
                className={cn(
                  'rounded-3xl border p-5 sm:p-6 space-y-4',
                  isDark
                    ? 'bg-emerald-950/50 border-teal-500/25'
                    : 'bg-white border-sky-200 shadow-xs'
                )}
              >
                <div className="flex items-center justify-between border-b border-emerald-500/15 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-sky-600 text-white text-xs font-extrabold uppercase tracking-wider">
                      Harapan 2
                    </span>
                    <span className={cn('text-xs font-semibold', isDark ? 'text-emerald-200/80' : 'text-slate-600')}>
                      Penghargaan Finalis II
                    </span>
                  </div>
                  <span className={cn('text-xs font-bold', isDark ? 'text-sky-300' : 'text-sky-700')}>
                    {groupedTiers.harapan2.length} Santri
                  </span>
                </div>

                {groupedTiers.harapan2.length === 0 ? (
                  <p className={cn('text-xs py-4 text-center', isDark ? 'text-emerald-200/60' : 'text-slate-400')}>
                    Tidak ada data Harapan 2 pada filter ini.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {groupedTiers.harapan2.map((w) => (
                      <WinnerCard key={w.id} winner={w} tier="harapan2" isDark={isDark} isLegacyPeriod={isLegacyPeriod} compact />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

interface WinnerCardProps {
  winner: PeriodWinner
  tier: 'gold' | 'silver' | 'bronze' | 'harapan1' | 'harapan2'
  isDark: boolean
  isLegacyPeriod: boolean
  compact?: boolean
}

const WinnerCard: React.FC<WinnerCardProps> = ({ winner, tier, isDark, isLegacyPeriod, compact = false }) => {
  const tierStyles = {
    gold: isDark
      ? 'border-amber-400/60 bg-gradient-to-br from-amber-950/60 via-[#102C25] to-[#0C241B] shadow-lg shadow-amber-500/10'
      : 'border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-white shadow-sm',
    silver: isDark
      ? 'border-slate-300/40 bg-gradient-to-br from-slate-900/70 via-[#102C25] to-[#0C241B]'
      : 'border-slate-300 bg-gradient-to-br from-slate-50 to-white shadow-xs',
    bronze: isDark
      ? 'border-amber-600/45 bg-gradient-to-br from-amber-950/40 via-[#102C25] to-[#0C241B]'
      : 'border-amber-200 bg-gradient-to-br from-orange-50/70 to-white shadow-xs',
    harapan1: isDark
      ? 'border-emerald-500/25 bg-[#0C241B]/80'
      : 'border-emerald-100 bg-emerald-50/40',
    harapan2: isDark
      ? 'border-sky-500/25 bg-[#0C241B]/80'
      : 'border-sky-100 bg-sky-50/40',
  }[tier]

  return (
    <div
      className={cn(
        'rounded-2xl border transition-all duration-200 hover:-translate-y-0.5',
        compact ? 'p-3.5' : 'p-5',
        tierStyles
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {isLegacyPeriod && (
              <span
                className={cn(
                  'text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full',
                  isDark ? 'bg-emerald-900/80 text-emerald-200' : 'bg-emerald-100 text-[#166534]'
                )}
              >
                {normalizeCategoryName(winner.category)}
              </span>
            )}
            {winner.jenjang && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full',
                  isDark ? 'bg-white/10 text-emerald-100' : 'bg-slate-100 text-slate-700'
                )}
              >
                <GraduationCap className="w-3 h-3" />
                {winner.jenjang}
              </span>
            )}
          </div>

          <h4
            className={cn(
              'font-extrabold truncate',
              compact ? 'text-sm' : 'text-base sm:text-lg',
              isDark ? 'text-white' : 'text-[#0C241B]'
            )}
          >
            {winner.student_name}
          </h4>

          <div
            className={cn(
              'flex items-center gap-1.5 text-xs font-medium',
              isDark ? 'text-emerald-200/80' : 'text-slate-600'
            )}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0 opacity-75" />
            <span>{winner.campus}</span>
          </div>
        </div>

        <div className="text-right shrink-0 space-y-1">
          <span
            className={cn(
              'inline-block text-[11px] font-black px-2.5 py-1 rounded-xl',
              tier === 'gold'
                ? 'bg-amber-400 text-amber-950'
                : tier === 'silver'
                ? 'bg-slate-200 text-slate-900'
                : tier === 'bronze'
                ? 'bg-amber-700 text-white'
                : tier === 'harapan1'
                ? 'bg-emerald-600 text-white'
                : 'bg-sky-600 text-white'
            )}
          >
            {winner.award}
          </span>
          {winner.score !== undefined && winner.score !== null && (
            <div className={cn('text-[11px] font-mono font-bold', isDark ? 'text-emerald-300/80' : 'text-slate-500')}>
              Skor: {winner.score}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
