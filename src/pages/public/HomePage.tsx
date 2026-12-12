import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowRight,
  Download,
  BookOpen,
  Archive,
  Trophy,
  Award,
  Calendar,
  Compass,
  ChevronDown,
  ShieldCheck,
  Atom,
  Binary,
  Microscope,
  FlaskConical,
  Clock,
  HelpCircle,
  LogIn,
  School,
  GraduationCap,
  FileText,
  Globe,
  ExternalLink,
} from 'lucide-react'
import { websiteContentService, type WebsiteContentConfig } from '../../services/websiteContentService'
import { hallOfFameService } from '../../services/hallOfFameService'
import { materiService } from '../../services/materiService'
import { PhotoMarqueeGallery } from '../../components/public/PhotoMarqueeGallery'
import { MonthlyCalendarView } from '../../components/calendar/MonthlyCalendarView'
import { OfficialWinnerDecreeSection } from '../../components/public/OfficialWinnerDecreeSection'
import { PublicWinnerRevealSection } from '../../components/public/PublicWinnerRevealSection'
import { ScrollReveal } from '../../components/ui/ScrollReveal'
import { ScrollToTopButton } from '../../components/ui/ScrollToTopButton'
import { cn } from '../../lib/utils'
import { getWhatsAppLink } from '../../lib/whatsapp'

export const HomePage: React.FC = () => {
  const [content, setContent] = useState<WebsiteContentConfig>(() =>
    websiteContentService.getContent()
  )
  const [hofOverview, setHofOverview] = useState(() => hallOfFameService.getHallOfFameOverview())
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0)

  useEffect(() => {
    // 1. Initial Cloud Sync on mount for multi-device cross-platform reliability
    websiteContentService.syncFromCloud().catch(() => {})
    hallOfFameService.syncFromCloud().catch(() => {})
    materiService.syncFromCloud().catch(() => {})

    // 2. Realtime Event Listeners
    const handleUpdate = () => {
      setContent(websiteContentService.getContent())
    }
    const handleUpdateHof = () => {
      setHofOverview(hallOfFameService.getHallOfFameOverview())
    }

    window.addEventListener('ogsoreg_website_content_updated', handleUpdate)
    window.addEventListener('ogsoreg_hof_settings_updated', handleUpdateHof)
    window.addEventListener('ogsoreg_hof_aggregates_updated', handleUpdateHof)

    return () => {
      window.removeEventListener('ogsoreg_website_content_updated', handleUpdate)
      window.removeEventListener('ogsoreg_hof_settings_updated', handleUpdateHof)
      window.removeEventListener('ogsoreg_hof_aggregates_updated', handleUpdateHof)
    }
  }, [])

  return (
    <div className="w-full bg-[#F5F8F4] text-[#0C241B]">
      {/* ========================================================================= */}
      {/* SECTION 01 — HERO SECTION (Deep Forest Palette with Cinematic Stage & Geometry) */}
      {/* ========================================================================= */}
      <section className="relative min-h-[96vh] bg-[#071510] text-white overflow-hidden flex items-center justify-center py-24 lg:py-32">
        {/* Layer 1: Real Auditorium Stage Photo Ambient Backdrop */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
          <img
            src="/foto/hero-bg.jpg"
            alt=""
            className="w-full h-full object-cover object-center opacity-30 filter saturate-150 contrast-125 mix-blend-luminosity scale-105"
          />
          {/* Multi-layered dark forest vignette for optimal text readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0C241B]/92 via-[#0A1E17]/85 to-[#071510]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgba(7,21,16,0.92)_75%)]" />
        </div>

        {/* Layer 2: Luminous Top Celestial God Rays & Emerald-Gold Aurora */}
        <div className="absolute -top-36 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-gradient-to-b from-emerald-400/25 via-emerald-600/10 to-transparent blur-3xl pointer-events-none animate-beam-pulse" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[380px] bg-[radial-gradient(ellipse_at_top,rgba(213,196,154,0.2)_0%,transparent_70%)] pointer-events-none blur-2xl" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-radial from-emerald-500/20 via-emerald-800/10 to-transparent blur-3xl pointer-events-none animate-glow-pulse" />
        <div className="absolute top-12 left-10 w-96 h-96 bg-radial from-[#166534]/35 to-transparent blur-3xl pointer-events-none animate-float-slow" />
        <div className="absolute bottom-10 right-10 w-[450px] h-[450px] bg-radial from-[#A7F3D0]/15 to-transparent blur-3xl pointer-events-none animate-float-reverse" />

        {/* Layer 3: Sacred Islamic 8-Point Star Mandala Rotator (Center-Background Watermark) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[760px] h-[760px] pointer-events-none opacity-15 animate-spin-very-slow hidden md:block">
          <svg viewBox="0 0 200 200" className="w-full h-full" fill="none" stroke="#A7F3D0" strokeWidth="0.65">
            <circle cx="100" cy="100" r="96" strokeDasharray="3 3" />
            <circle cx="100" cy="100" r="72" />
            <rect x="36" y="36" width="128" height="128" stroke="#A7F3D0" />
            <rect x="36" y="36" width="128" height="128" stroke="#A7F3D0" transform="rotate(45 100 100)" />
            <polygon points="100,6 124,76 194,100 124,124 100,194 76,124 6,100 76,76" stroke="#D5C49A" strokeWidth="0.5" />
            <polygon points="100,16 120,80 184,100 120,120 100,184 80,120 16,100 80,80" stroke="#10B981" strokeWidth="0.5" transform="rotate(22.5 100 100)" />
            <circle cx="100" cy="100" r="46" strokeDasharray="2 4" stroke="#A7F3D0" />
            <circle cx="100" cy="100" r="24" fill="#A7F3D0" fillOpacity="0.06" />
          </svg>
        </div>

        {/* Layer 4: Orbiting Wireframe Scientific Atom Rings */}
        <div className="absolute -right-24 top-1/4 w-[420px] h-[420px] pointer-events-none opacity-20 hidden lg:block">
          <div className="w-full h-full border-2 border-dashed border-[#A7F3D0] rounded-full animate-orbit" />
          <div className="absolute inset-8 border border-emerald-400 rounded-full animate-orbit-reverse" />
          <div className="absolute inset-20 border border-[#D5C49A] rounded-full animate-orbit" />
        </div>

        <div className="absolute -left-24 bottom-16 w-96 h-96 pointer-events-none opacity-15 hidden lg:block">
          <div className="w-full h-full border border-dashed border-[#A7F3D0] rounded-full animate-orbit-reverse" />
          <div className="absolute inset-10 border border-[#166534] rounded-full animate-orbit" />
          <div className="absolute inset-24 border border-emerald-300 rounded-full animate-orbit" />
        </div>

        {/* Layer 5: Cyber-Academic Perspective Floor Grid */}
        <div className="absolute bottom-0 left-0 right-0 h-44 hero-perspective-grid pointer-events-none opacity-35" />

        {/* Layer 6: Floating 3D Glass Badges (Desktop Side Accents) */}
        <div className="hidden 2xl:flex absolute left-10 top-1/3 -translate-y-1/2 items-center gap-3.5 p-3.5 rounded-2xl glass-panel-dark border border-emerald-400/30 shadow-2xl animate-float-slow pointer-events-none backdrop-blur-md">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-[#A7F3D0] shadow-inner">
            <Atom className="w-6 h-6 animate-spin-very-slow" />
          </div>
          <div className="text-left pr-2">
            <div className="text-xs font-bold text-white tracking-wide">MAFIKIB Modern</div>
            <div className="text-[10px] text-emerald-300/80">Matematika • Fisika • Kimia • Biologi</div>
          </div>
        </div>

        <div className="hidden 2xl:flex absolute right-10 top-1/3 -translate-y-1/2 items-center gap-3.5 p-3.5 rounded-2xl glass-panel-dark border border-[#D5C49A]/40 shadow-2xl animate-float-reverse pointer-events-none backdrop-blur-md">
          <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-[#D5C49A] shadow-inner">
            <BookOpen className="w-6 h-6" />
          </div>
          <div className="text-left pr-2">
            <div className="text-xs font-bold text-white tracking-wide">Ayat-Ayat Kauniyah</div>
            <div className="text-[10px] text-amber-200/80">Integrasi Nilai Qur’ani & Sains</div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full z-10">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            {/* Official Event Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-950/90 border border-emerald-400/40 text-xs font-semibold tracking-wide text-[#A7F3D0] shadow-lg shadow-emerald-950/60 backdrop-blur-md hover:border-emerald-300 transition-colors">
              <img src="/logo.png" alt="Logo OGSO" className="w-4 h-4 object-contain" />
              <span>{content.competitionInfo.name} {content.competitionInfo.arabicYear}/{content.competitionInfo.masehiYear}</span>
            </div>

            {/* Creative Display Headline */}
            <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-tight font-sans drop-shadow-md">
              {(() => {
                let headline = content.hero.displayHeadline || 'Be A Scientist, Be Closer To Allah'
                if (
                  headline.toLowerCase().includes('scientist') &&
                  headline.toLowerCase().includes('closer')
                ) {
                  headline = 'Be A Scientist, Be Closer To Allah'
                }

                let line1 = 'Be A Scientist,'
                let line2 = 'Be Closer To Allah'

                if (headline.includes('\n')) {
                  const parts = headline.split('\n')
                  line1 = parts[0].trim()
                  line2 = parts.slice(1).join(' ').trim()
                } else if (headline.includes(',')) {
                  const parts = headline.split(',')
                  line1 = parts[0].trim() + (parts[0].trim().endsWith(',') ? '' : ',')
                  line2 = parts.slice(1).join(',').trim()
                }

                return (
                  <>
                    <span className="block">{line1}</span>
                    <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#A7F3D0] via-[#86EFAC] to-[#D5C49A] drop-shadow-sm mt-1 sm:mt-2">
                      {line2}
                    </span>
                  </>
                )
              })()}
            </h1>

            {/* Official Indonesian Competition Theme */}
            <div className="max-w-3xl mx-auto">
              <blockquote className="text-base sm:text-xl font-medium text-[#D5C49A] italic px-6 py-3.5 border-y border-emerald-500/30 bg-emerald-950/60 rounded-2xl backdrop-blur-md shadow-2xl">
                “{content.hero.officialTheme}”
              </blockquote>
            </div>

            {/* Subheadline */}
            <p className="text-sm sm:text-base text-emerald-100/90 max-w-2xl mx-auto font-normal leading-relaxed drop-shadow-sm">
              {content.hero.subheadline}
            </p>

            {/* Primary & Secondary Call to Actions */}
            <div className="pt-4 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/pendaftaran"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-bold text-sm text-[#0C241B] bg-gradient-to-r from-[#A7F3D0] via-[#86EFAC] to-[#4ADE80] hover:from-[#86EFAC] hover:to-[#22C55E] shadow-xl shadow-emerald-950/60 hover:shadow-emerald-500/25 hover:-translate-y-0.5 transition-all duration-300 shimmer-sweep"
              >
                <span>{content.hero.primaryCtaText}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>

              <a
                href="#tentang"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm text-emerald-100 bg-emerald-950/70 hover:bg-emerald-900/90 border border-emerald-500/40 hover:border-emerald-300 hover:-translate-y-0.5 transition-all duration-300 backdrop-blur-md"
              >
                <Compass className="w-4 h-4 text-[#A7F3D0]" />
                <span>{content.hero.secondaryCtaText}</span>
              </a>

              <a
                href={content.hero.officialJuklakUrl}
                download="Petunjuk_Pelaksanaan_OGSO_2026.pdf"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-xs text-[#D5C49A] bg-emerald-950/50 hover:bg-emerald-900/70 border border-[#D5C49A]/40 hover:border-[#D5C49A]/70 hover:-translate-y-0.5 transition-all duration-300 backdrop-blur-md"
                title="Unduh Petunjuk Pelaksanaan (JUKLAK) Resmi PDF"
              >
                <Download className="w-4 h-4" />
                <span>Unduh JUKLAK 2026</span>
              </a>

              <a
                href="#pengumuman-hasil"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-bold text-xs text-[#102C25] bg-gradient-to-r from-[#DCC78F] to-[#C6A45B] hover:from-[#C6A45B] hover:to-[#DCC78F] border border-[#C6A45B] hover:-translate-y-0.5 transition-all duration-300 shadow-md backdrop-blur-md group"
              >
                <Trophy className="w-4 h-4 text-[#102C25] group-hover:rotate-12 transition-transform" />
                <span>Pengumuman Hasil & Finalis</span>
              </a>

              <a
                href="https://ogso.gontor.ac.id/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-xs text-[#A7F3D0] bg-emerald-950/70 hover:bg-emerald-900/90 border border-emerald-500/50 hover:border-[#22C55E] hover:-translate-y-0.5 transition-all duration-300 shadow-md backdrop-blur-md group"
                title="Buka Portal LMS / CBT Moodle OGSO Pusat (https://ogso.gontor.ac.id/)"
              >
                <Globe className="w-4 h-4 text-[#22C55E] group-hover:rotate-12 transition-transform" />
                <span>Portal OGSO</span>
                <ExternalLink className="w-3.5 h-3.5 text-emerald-300/80 group-hover:text-white" />
              </a>
            </div>

            {/* Key Facts Highlights Strip (Elevated Interactive Glass Cards with Rich Icons) */}
            <div className="pt-10 grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4 max-w-4xl mx-auto">
              <ScrollReveal direction="up" delay={100}>
                <div className="p-4 sm:p-5 rounded-2xl luxury-card-dark glass-panel-dark border border-emerald-400/25 hover:border-[#A7F3D0]/80 transition-all duration-300 shimmer-sweep group cursor-default text-left relative overflow-hidden h-full">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-3xl sm:text-4xl font-black text-white group-hover:text-[#A7F3D0] transition-colors">20</div>
                    <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                      <School className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-[#A7F3D0] uppercase tracking-wider">Kampus Cabang</div>
                  <div className="text-[10px] text-emerald-300/80 mt-0.5">Delegasi se-Indonesia</div>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="up" delay={200}>
                <div className="p-4 sm:p-5 rounded-2xl luxury-card-dark glass-panel-dark border border-amber-400/25 hover:border-[#D5C49A]/80 transition-all duration-300 shimmer-sweep group cursor-default text-left relative overflow-hidden h-full">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-3xl sm:text-4xl font-black text-white group-hover:text-[#D5C49A] transition-colors">5</div>
                    <div className="p-2 rounded-xl bg-amber-500/15 text-[#D5C49A] border border-amber-400/30 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-[#D5C49A] uppercase tracking-wider">Jenjang Tingkat</div>
                  <div className="text-[10px] text-amber-200/80 mt-0.5">Kelas 1 hingga Kelas 5 KMI</div>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="up" delay={300}>
                <div className="p-4 sm:p-5 rounded-2xl luxury-card-dark glass-panel-dark border border-emerald-400/25 hover:border-[#A7F3D0]/80 transition-all duration-300 shimmer-sweep group cursor-default text-left relative overflow-hidden h-full">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-3xl sm:text-4xl font-black text-white group-hover:text-[#A7F3D0] transition-colors">40</div>
                    <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                      <FileText className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-[#A7F3D0] uppercase tracking-wider">Soal Isian</div>
                  <div className="text-[10px] text-emerald-300/80 mt-0.5">Short essay berbasis nalar</div>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="up" delay={400}>
                <div className="p-4 sm:p-5 rounded-2xl luxury-card-dark glass-panel-dark border border-teal-400/25 hover:border-[#A7F3D0]/80 transition-all duration-300 shimmer-sweep group cursor-default text-left relative overflow-hidden h-full">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-3xl sm:text-4xl font-black text-white group-hover:text-[#A7F3D0] transition-colors">90</div>
                    <div className="p-2 rounded-xl bg-teal-500/15 text-teal-300 border border-teal-400/30 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                      <Clock className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-[#A7F3D0] uppercase tracking-wider">Menit Ujian</div>
                  <div className="text-[10px] text-emerald-300/80 mt-0.5">CBT via Safe Exam Browser</div>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 01.5 — RUNNING TEXT PHOTO GALLERY (Dokumentasi & Kilas Balik)     */}
      {/* ========================================================================= */}
      <PhotoMarqueeGallery variant="light" />

      {/* ========================================================================= */}
      {/* SECTION 02 — ABOUT OGSO (Editorial & Academic Philosophy) */}
      {/* ========================================================================= */}
      <section id="tentang" className="relative py-20 lg:py-28 bg-gradient-to-b from-[#F5F8F4] via-emerald-50/40 to-[#F5F8F4] border-b border-emerald-950/10 overflow-hidden">
        {/* Anti-flat ambient decoration & dot pattern */}
        <div className="absolute inset-0 bg-dot-pattern opacity-45 pointer-events-none" />
        <div className="absolute -top-36 -right-36 w-96 h-96 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none animate-float-slow" />
        <div className="absolute -bottom-36 -left-36 w-96 h-96 bg-teal-400/15 rounded-full blur-3xl pointer-events-none animate-float-reverse" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Heading & Philosophy */}
            <ScrollReveal direction="left" delay={50} className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold uppercase tracking-wider">
                <GraduationCap className="w-3.5 h-3.5 text-[#166534]" />
                <span>Tentang Kompetisi</span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#0C241B] leading-tight">
                Integrasi 100% Ilmu Agama & 100% Ilmu Sains
              </h2>

              <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-normal">
                <strong>Inter-Campus Online Gontor Science Olympiad (OGSO)</strong> adalah kegiatan edukasi dan ajang talenta sains berbentuk perlombaan daring yang diselenggarakan untuk mengasah kecerdasan, meningkatkan kemampuan akademik, dan memperluas wawasan santri di seluruh kampus Pondok Modern Darussalam Gontor di Indonesia.
              </p>

              <div className="p-6 rounded-3xl bg-white border border-emerald-900/10 shadow-sm hover:shadow-md hover:border-emerald-500/40 transition-all space-y-3 relative overflow-hidden group">
                <div className="text-xs font-extrabold uppercase tracking-widest text-[#166534] flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#166534]" />
                  <span>Falsafah Trimurti Pendiri Pondok</span>
                </div>
                <blockquote className="text-sm italic text-slate-800 leading-relaxed font-medium">
                  “Kegiatan ini adalah wujud nyata menyeimbangkan ilmu pengetahuan umum dan agama, sebagaimana yang dicanangkan Trimurti: 100% ilmu agama dan 100% ilmu umum demi meregenerasi ulama yang intelek, bukan intelek yang sekadar tahu agama.”
                </blockquote>
                <div className="text-xs font-bold text-slate-500 text-right">
                  — Petunjuk Pelaksanaan Resmi OGSO 1448/2026
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/tentang"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#166534] hover:text-[#0C241B] group"
                >
                  <span>Baca Selengkapnya Profil & Tujuan Kegiatan</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
                </Link>
              </div>
            </ScrollReveal>

            {/* Right Column: 4 Pillars of Excellence (Interactive Hover Cards) */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4.5">
              <ScrollReveal direction="right" delay={100}>
                <div className="p-6 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 group h-full">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#166534] flex items-center justify-center shadow-xs group-hover:scale-110 group-hover:bg-[#166534] group-hover:text-white transition-all duration-300">
                    <Atom className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Kecerdasan Saintifik</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Menumbuhkan kecintaan terhadap sains dan teknologi melalui penalaran logika dan problem-solving yang kokoh.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="right" delay={200}>
                <div className="p-6 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 group h-full">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#166534] flex items-center justify-center shadow-xs group-hover:scale-110 group-hover:bg-[#166534] group-hover:text-white transition-all duration-300">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Integritas & Kejujuran</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pelaksanaan diawasi secara terpusat dengan Safe Exam Browser dan pemantauan kamera sudut luas via Zoom.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="right" delay={300}>
                <div className="p-6 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 group h-full">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#166534] flex items-center justify-center shadow-xs group-hover:scale-110 group-hover:bg-[#166534] group-hover:text-white transition-all duration-300">
                    <School className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Konektivitas 20 Kampus</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Menghubungkan 12 kampus putra dan 8 kampus putri dalam wadah kompetisi yang sportif dan penuh ukhuwah.
                  </p>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="right" delay={400}>
                <div className="p-6 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 group h-full">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#166534] flex items-center justify-center shadow-xs group-hover:scale-110 group-hover:bg-[#166534] group-hover:text-white transition-all duration-300">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Kurikulum KMI Terpadu</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Materi disusun relevan dengan kurikulum Kulliyatu-l-Mu’allimin Al-Islamiyah dan standar olimpiade nasional.
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 03 — EXPLORE THE SCIENCES (4 Bidang Studi MAFIKIB) */}
      {/* ========================================================================= */}
      <section className="relative py-20 lg:py-28 bg-gradient-to-b from-white via-slate-50/60 to-white border-b border-emerald-950/10 overflow-hidden">
        {/* Anti-flat ambient grid pattern & radial glows */}
        <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />
        <div className="absolute top-1/4 -left-32 w-80 h-80 bg-indigo-300/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 -right-32 w-80 h-80 bg-amber-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold uppercase tracking-wider">
                <span>Bidang Keilmuan</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0C241B]">
                Eksplorasi Empat Pilar Sains (MAFIKIB)
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Materi olimpiade menguji pemahaman konseptual dan aplikasi analitis santri dalam empat bidang ilmu alam dan eksak.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* 1. Matematika */}
            <ScrollReveal direction="up" delay={100}>
              <div className="relative overflow-hidden group p-7 rounded-3xl bg-white border border-slate-200 hover:border-indigo-400 hover:-translate-y-2 hover:shadow-xl hover:shadow-indigo-950/5 transition-all duration-300 flex flex-col justify-between h-full">
                {/* Background Watermark Icon */}
                <Binary className="absolute -right-5 -top-5 w-32 h-32 text-indigo-500/10 group-hover:text-indigo-500/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 pointer-events-none" />

                <div className="relative z-10">
                  {/* Header: Icon Box & Badge */}
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-700 to-[#166534] text-white flex items-center justify-center shadow-md shadow-indigo-900/10 group-hover:scale-105 group-hover:shadow-indigo-600/25 transition-all duration-300 shrink-0">
                      <Binary className="w-7 h-7 text-[#A7F3D0]" />
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200/70 shadow-2xs">
                      Jenjang 1 – 5
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-indigo-900 transition-colors">
                      Matematika
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed min-h-[64px]">
                      Aljabar, aritmetika, geometri, trigonometri, barisan dan deret, hingga kalkulus limit fungsi dan statistika analitik.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-6 relative z-10 flex items-center justify-between gap-3">
                  <Link
                    to="/materi/silabus"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-800 hover:text-indigo-950 group-hover:underline"
                  >
                    <span>Lihat Silabus</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-lg">
                    Kelas 1–5
                  </span>
                </div>
              </div>
            </ScrollReveal>

            {/* 2. Fisika */}
            <ScrollReveal direction="up" delay={200}>
              <div className="relative overflow-hidden group p-7 rounded-3xl bg-white border border-slate-200 hover:border-sky-400 hover:-translate-y-2 hover:shadow-xl hover:shadow-sky-950/5 transition-all duration-300 flex flex-col justify-between h-full">
                {/* Background Watermark Icon */}
                <Atom className="absolute -right-5 -top-5 w-32 h-32 text-sky-500/10 group-hover:text-sky-500/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-700 to-[#166534] text-white flex items-center justify-center shadow-md shadow-sky-900/10 group-hover:scale-105 group-hover:shadow-sky-600/25 transition-all duration-300 shrink-0">
                      <Atom className="w-7 h-7 text-[#A7F3D0]" />
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-sky-800 bg-sky-50 border border-sky-200/70 shadow-2xs">
                      Jenjang 1 – 5
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-sky-900 transition-colors">
                      Fisika
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed min-h-[64px]">
                      Pengukuran, mekanika Newton, getaran & gelombang, optika geometri, termodinamika kalor, hingga elektromagnetika modern.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-6 relative z-10 flex items-center justify-between gap-3">
                  <Link
                    to="/materi/silabus"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-800 hover:text-sky-950 group-hover:underline"
                  >
                    <span>Lihat Silabus</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-lg">
                    Kelas 1–5
                  </span>
                </div>
              </div>
            </ScrollReveal>

            {/* 3. Biologi */}
            <ScrollReveal direction="up" delay={300}>
              <div className="relative overflow-hidden group p-7 rounded-3xl bg-white border border-slate-200 hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl hover:shadow-emerald-950/5 transition-all duration-300 flex flex-col justify-between h-full">
                {/* Background Watermark Icon */}
                <Microscope className="absolute -right-5 -top-5 w-32 h-32 text-emerald-500/10 group-hover:text-emerald-500/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#166534] to-[#0A2E1A] text-white flex items-center justify-center shadow-md shadow-emerald-900/10 group-hover:scale-105 group-hover:shadow-emerald-600/25 transition-all duration-300 shrink-0">
                      <Microscope className="w-7 h-7 text-[#A7F3D0]" />
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/70 shadow-2xs">
                      Jenjang 1 – 5
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-[#166534] transition-colors">
                      Biologi
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed min-h-[64px]">
                      Organisasi kehidupan, fisiologi sistem manusia, botani, pewarisan sifat genetika, ekologi ekosistem, dan bioteknologi.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-6 relative z-10 flex items-center justify-between gap-3">
                  <Link
                    to="/materi/silabus"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#166534] hover:text-[#0C241B] group-hover:underline"
                  >
                    <span>Lihat Silabus</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-lg">
                    Kelas 1–5
                  </span>
                </div>
              </div>
            </ScrollReveal>

            {/* 4. Kimia (Khusus Jenjang 5) */}
            <ScrollReveal direction="up" delay={400}>
              <div className="relative overflow-hidden group p-7 rounded-3xl bg-white border border-amber-300/80 hover:border-amber-500 hover:-translate-y-2 hover:shadow-xl hover:shadow-amber-950/10 transition-all duration-300 flex flex-col justify-between h-full">
                {/* Background Watermark Icon */}
                <FlaskConical className="absolute -right-5 -top-5 w-32 h-32 text-amber-500/10 group-hover:text-amber-500/20 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-600 via-yellow-600 to-[#166534] text-white flex items-center justify-center shadow-md shadow-amber-900/10 group-hover:scale-105 group-hover:shadow-amber-600/25 transition-all duration-300 shrink-0">
                      <FlaskConical className="w-7 h-7 text-amber-100" />
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-amber-950 bg-gradient-to-r from-amber-100 to-amber-200 border border-amber-300 shadow-2xs">
                      Khusus Jenjang 5
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-amber-900 transition-colors">
                      Kimia
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed min-h-[64px]">
                      Struktur atom, sistem periodik unsur, tata nama senyawa, persamaan reaksi, konsep mol, dan profil ilmuwan kimia Muslim.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 mt-6 relative z-10 flex items-center justify-between gap-3">
                  <Link
                    to="/materi/silabus"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:text-amber-950 group-hover:underline"
                  >
                    <span>Lihat Silabus</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                    Kelas 5 KMI
                  </span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 04 — COMPETITION CATEGORIES (5 Jenjang Tingkat) */}
      {/* ========================================================================= */}
      <section className="relative py-20 lg:py-28 bg-gradient-to-b from-[#F5F8F4] via-emerald-50/30 to-[#F5F8F4] border-b border-emerald-950/10 overflow-hidden">
        {/* Anti-flat ambient pattern */}
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-emerald-300/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 left-10 w-72 h-72 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold uppercase tracking-wider">
                <span>Struktur Kategori</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0C241B]">
                Lima Jenjang Kompetisi Santri
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Setiap kampus kontingen mendelegasikan tepat <strong>20 peserta</strong> (4 peserta pada masing-masing jenjang) sesuai pemetaan resmi KMI:
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4.5">
            {/* Jenjang 1 */}
            <ScrollReveal direction="up" delay={50}>
              <div className="group p-6 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 flex flex-col justify-between relative overflow-hidden h-full">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-lg group-hover:bg-[#166534] group-hover:text-white transition-colors">
                      Tingkat 1
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">4 Peserta</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-[#166534] transition-colors">Jenjang 1</h3>
                  <div className="text-xs font-bold text-slate-800 bg-[#F5F8F4] p-3 rounded-xl border border-slate-200/60">
                    Kelas 1 KMI
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 pt-1">
                    <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Materi Ujian:</div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" /><span>Matematika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0" /><span>Fisika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" /><span>Biologi</span></div>
                  </div>
                </div>
                <div className="pt-3.5 border-t border-slate-100 mt-4 text-[11px] text-slate-400 font-medium">
                  Pondok Modern Darussalam Gontor
                </div>
              </div>
            </ScrollReveal>

            {/* Jenjang 2 */}
            <ScrollReveal direction="up" delay={100}>
              <div className="group p-6 sm:p-7 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 flex flex-col justify-between relative overflow-hidden h-full">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-lg group-hover:bg-[#166534] group-hover:text-white transition-colors">
                      Tingkat 2
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">4 Peserta</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-[#166534] transition-colors">Jenjang 2</h3>
                  <div className="text-xs font-bold text-slate-800 bg-[#F5F8F4] p-3 rounded-xl border border-slate-200/60">
                    Kelas 2 KMI
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 pt-1">
                    <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Materi Ujian:</div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" /><span>Matematika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0" /><span>Fisika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" /><span>Biologi</span></div>
                  </div>
                </div>
                <div className="pt-3.5 border-t border-slate-100 mt-4 text-[11px] text-slate-400 font-medium">
                  Pondok Modern Darussalam Gontor
                </div>
              </div>
            </ScrollReveal>

            {/* Jenjang 3 */}
            <ScrollReveal direction="up" delay={150}>
              <div className="group p-6 sm:p-7 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 flex flex-col justify-between relative overflow-hidden h-full">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-lg group-hover:bg-[#166534] group-hover:text-white transition-colors">
                      Tingkat 3
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">4 Peserta</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-[#166534] transition-colors">Jenjang 3</h3>
                  <div className="text-xs font-bold text-slate-800 bg-[#F5F8F4] p-3 rounded-xl border border-slate-200/60">
                    Kelas 1 Int & 3 KMI
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 pt-1">
                    <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Materi Ujian:</div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" /><span>Matematika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0" /><span>Fisika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" /><span>Biologi</span></div>
                  </div>
                </div>
                <div className="pt-3.5 border-t border-slate-100 mt-4 text-[11px] text-slate-400 font-medium">
                  Pondok Modern Darussalam Gontor
                </div>
              </div>
            </ScrollReveal>

            {/* Jenjang 4 */}
            <ScrollReveal direction="up" delay={200}>
              <div className="group p-6 sm:p-7 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-xl transition-all duration-300 flex flex-col justify-between relative overflow-hidden h-full">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-lg group-hover:bg-[#166534] group-hover:text-white transition-colors">
                      Tingkat 4
                    </span>
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2.5 py-0.5 rounded-full">4 Peserta</span>
                  </div>
                  <h3 className="text-xl font-bold text-[#0C241B] group-hover:text-[#166534] transition-colors">Jenjang 4</h3>
                  <div className="text-xs font-bold text-slate-800 bg-[#F5F8F4] p-3 rounded-xl border border-slate-200/60">
                    Kelas 3 Int & 4 KMI
                  </div>
                  <div className="space-y-2 text-xs text-slate-600 pt-1">
                    <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">Materi Ujian:</div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" /><span>Matematika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0" /><span>Fisika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" /><span>Biologi</span></div>
                  </div>
                </div>
                <div className="pt-3.5 border-t border-slate-100 mt-4 text-[11px] text-slate-400 font-medium">
                  Pondok Modern Darussalam Gontor
                </div>
              </div>
            </ScrollReveal>

            {/* Jenjang 5 (Special Card with Emerald & Gold Glow) */}
            <ScrollReveal direction="up" delay={250}>
              <div className="group p-6 sm:p-7 rounded-3xl bg-gradient-to-b from-emerald-50/70 via-white to-white border-2 border-[#166534] shadow-md hover:border-emerald-600 hover:-translate-y-2.5 hover:shadow-2xl transition-all duration-300 flex flex-col justify-between relative overflow-hidden h-full">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-[#A7F3D0]/40 to-transparent pointer-events-none rounded-bl-full" />

                <div className="space-y-4 relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-white bg-[#166534] px-3 py-1 rounded-lg shadow-xs group-hover:bg-emerald-700 transition-colors">
                      Tingkat 5
                    </span>
                    <span className="text-[11px] font-bold text-white bg-emerald-800 px-3 py-0.5 rounded-full shadow-xs">4 Peserta</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-[#0C241B]">Jenjang 5</h3>
                    <span className="text-[10px] font-bold text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full inline-block mt-1">
                      Materi Lengkap + Kimia
                    </span>
                  </div>
                  <div className="text-xs font-bold text-emerald-950 bg-emerald-100/70 p-3 rounded-xl border border-emerald-300/80">
                    Kelas 5 KMI
                  </div>
                  <div className="space-y-2 text-xs text-slate-700 pt-1">
                    <div className="font-bold text-emerald-900 text-[11px] uppercase tracking-wider">Materi Terpadu:</div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" /><span>Matematika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0" /><span>Fisika</span></div>
                    <div className="flex items-center gap-2.5 font-medium text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0" /><span>Biologi</span></div>
                    <div className="flex items-center gap-2.5 font-bold text-[#166534]"><span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" /><span>Kimia Khusus</span></div>
                  </div>
                </div>
                <div className="pt-3 border-t border-emerald-200 mt-4 text-[10px] text-[#166534] font-bold relative z-10">
                  Tingkat Tertinggi KMI
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 05 — COMPETITION CALENDAR (Google Calendar-Style Monthly View)     */}
      {/* ========================================================================= */}
      <section id="jadwal" className="relative py-16 lg:py-24 bg-gradient-to-b from-[#F5F8F4] via-emerald-50/20 to-white border-y border-slate-200/80 overflow-hidden">
        {/* Ambient subtle backdrop */}
        <div className="absolute inset-0 bg-grid-pattern opacity-25 pointer-events-none" />
        <div className="absolute -top-24 left-1/3 w-80 h-80 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Section Header */}
          <ScrollReveal direction="up" delay={0}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2 border-b border-slate-200">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold uppercase tracking-wider">
                  <Calendar className="w-3.5 h-3.5 text-[#166534]" />
                  <span>Kalender Inter-Campus OGSO 1448/2026</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0C241B] tracking-tight">
                  Jadwal & Agenda Pelaksanaan
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Rangkaian kegiatan resmi terjadwal secara terpadu antar-kampus
                  Pondok Modern Darussalam Gontor di seluruh Indonesia.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to="/jadwal"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#166534] hover:bg-[#0F3D20] transition-colors shadow-xs"
                >
                  <span>Halaman Kalender Penuh</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </ScrollReveal>

          {/* Google Calendar-Style Monthly View */}
          <ScrollReveal direction="up" delay={100}>
            <MonthlyCalendarView />
          </ScrollReveal>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 06 — AWARDS & RECOGNITION (Restrained Gold, Silver, Bronze) */}
      {/* ========================================================================= */}
      <section className="py-20 lg:py-28 bg-[#0C241B] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950 border border-emerald-600/40 text-[#A7F3D0] text-xs font-bold uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5 text-[#D5C49A]" />
                <span>Apresiasi & Penghargaan</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
                Apresiasi Prestasi Santri Saintis
              </h2>
              <p className="text-sm text-emerald-200/80 leading-relaxed">
                Penghargaan resmi yang dianugerahkan kepada para finalis berprestasi dan kontingen kampus terbaik pada Babak Final OGSO 1448/2026.
              </p>
            </div>
          </ScrollReveal>

          {/* ========================================================================= */}
          {/* BARIS 1: PIALA JUARA UMUM KAMPUS (SUPREME HIGHLIGHT - HOLOGRAPHIC THEME) */}
          {/* ========================================================================= */}
          <ScrollReveal direction="zoom" delay={100} className="mb-10 sm:mb-12">
            <div className="relative rounded-3xl p-[2px] holographic-border-flow holographic-glow group hover:scale-[1.01] transition-all duration-500">
              <div className="relative p-6 sm:p-10 rounded-[22px] bg-gradient-to-r from-[#0a1128]/95 via-[#0f172a]/95 to-[#1e1138]/95 overflow-hidden shimmer-sweep">
                {/* Iridescent Holographic Overlay & Dynamic Ambient Glows */}
                <div className="absolute inset-0 holographic-overlay pointer-events-none mix-blend-screen opacity-80" />
                <div className="absolute -top-24 -right-24 w-80 h-80 bg-fuchsia-500/25 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-cyan-400/25 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute top-1/2 left-1/3 -translate-y-1/2 w-72 h-72 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute top-0 right-0 w-44 h-44 bg-gradient-to-bl from-cyan-300/25 via-fuchsia-400/15 to-transparent pointer-events-none rounded-bl-full" />

                <div className="relative z-10 flex flex-col lg:flex-row items-center lg:items-center justify-between gap-6 lg:gap-10">
                  {/* Left: Trophy Icon & Core Info */}
                  <div className="flex flex-col sm:flex-row items-center sm:items-center text-center sm:text-left gap-5 sm:gap-6 flex-1">
                    <div className="relative shrink-0">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl holographic-sheen text-slate-950 flex items-center justify-center shadow-2xl shadow-cyan-500/30 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 border border-white/40">
                        <Trophy className="w-10 h-10 sm:w-12 sm:h-12 text-slate-950 drop-shadow-md" />
                      </div>
                      <div className="absolute -bottom-2 -right-2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-indigo-300 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow-md shadow-fuchsia-500/40 border border-white/60">
                        Juara Umum
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-950/80 border border-fuchsia-400/50 text-fuchsia-200 text-xs font-black uppercase tracking-widest shadow-inner shadow-fuchsia-500/20 backdrop-blur-sm">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
                        <span className="bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-indigo-200 bg-clip-text text-transparent font-black">
                          Penghargaan Tertinggi Kontingen
                        </span>
                      </div>
                      <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-fuchsia-200 tracking-tight">
                        Piala Juara Umum Kampus
                      </h3>
                      <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl font-normal">
                        Kampus kontingen dengan perolehan pemenang terbanyak dianugerahi{' '}
                        <strong className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-pink-300 to-indigo-200 font-bold">
                          Piala Penghargaan Khusus
                        </strong>.
                      </p>
                    </div>
                  </div>

                  {/* Right: Badge / Key Highlight Pill */}
                  <div className="shrink-0 w-full sm:w-auto flex flex-col sm:flex-row lg:flex-col gap-3 justify-center">
                    <div className="px-5 py-3.5 rounded-2xl bg-slate-950/70 border border-cyan-400/40 text-center space-y-0.5 backdrop-blur-md shadow-lg shadow-cyan-500/10 group-hover:border-fuchsia-400/50 transition-colors">
                      <div className="text-[11px] font-extrabold uppercase tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-fuchsia-300">
                        Kategori Kontingen
                      </div>
                      <div className="text-sm sm:text-base font-extrabold text-white">
                        Akumulasi Medali Terbanyak
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* ========================================================================= */}
          {/* BARIS 2: JUARA 1, 2, 3 (OLYMPIC LAYOUT: JUARA 2 KIRI, JUARA 1 TENGAH, JUARA 3 KANAN) */}
          {/* ========================================================================= */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 items-stretch pt-4">
            {/* Juara 2 — Perak (KIRI di desktop) */}
            <ScrollReveal direction="up" delay={100} className="order-2 md:order-1 h-full">
              <div className="p-8 rounded-3xl bg-gradient-to-b from-slate-900/60 via-emerald-950/50 to-black/70 border-2 border-slate-300/80 shadow-2xl shadow-slate-400/10 text-center space-y-5 hover:-translate-y-2 hover:shadow-slate-300/25 transition-all duration-300 shimmer-sweep group relative overflow-hidden h-full flex flex-col justify-between">
                <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-slate-300/20 to-transparent pointer-events-none rounded-bl-full" />

                <div className="space-y-5">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-slate-100 via-slate-300 to-slate-400 text-slate-900 mx-auto flex items-center justify-center font-black shadow-xl shadow-slate-400/30 group-hover:scale-105 group-hover:-rotate-3 transition-transform duration-300">
                    <Award className="w-10 h-10 text-slate-900" />
                  </div>
                  <div className="relative z-10">
                    <span className="text-[11px] font-extrabold uppercase tracking-widest text-slate-300 px-3 py-1 rounded-full bg-slate-900/80 border border-slate-400/40 inline-block">
                      Peringkat II
                    </span>
                    <h3 className="text-3xl font-black text-white mt-2">Juara 2</h3>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/40 border border-slate-400/30 text-xs text-slate-200 space-y-1 relative z-10">
                  <div className="font-extrabold text-white text-sm">Medali Perak</div>
                  <div className="text-slate-300/80 font-medium">+ Piagam Penghargaan Resmi</div>
                </div>
              </div>
            </ScrollReveal>

            {/* Juara 1 — Emas (TENGAH di desktop, seukuran dengan Juara 2 & 3) */}
            <ScrollReveal direction="up" delay={0} className="order-1 md:order-2 h-full">
              <div className="p-8 rounded-3xl bg-gradient-to-b from-amber-950/60 via-emerald-950/60 to-black/80 border-2 border-amber-400 shadow-2xl shadow-amber-500/25 text-center space-y-5 hover:-translate-y-2 hover:shadow-amber-400/40 transition-all duration-300 shimmer-sweep group relative overflow-hidden h-full flex flex-col justify-between">
                <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-amber-400/30 to-transparent pointer-events-none rounded-bl-full animate-glow-pulse" />

                <div className="space-y-5">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 text-emerald-950 mx-auto flex items-center justify-center font-black shadow-xl shadow-amber-500/40 group-hover:scale-105 group-hover:rotate-3 transition-transform duration-300">
                    <Trophy className="w-10 h-10 text-amber-950" />
                  </div>
                  <div className="relative z-10">
                    <span className="text-[11px] font-black uppercase tracking-widest text-amber-950 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 shadow-md inline-flex items-center gap-1.5 animate-pulse">
                      👑 Peringkat I
                    </span>
                    <h3 className="text-3xl font-black text-white mt-2">Juara 1</h3>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/40 border border-amber-400/40 text-xs text-amber-200 space-y-1 relative z-10">
                  <div className="font-extrabold text-amber-300 text-sm">Medali Emas Utama</div>
                  <div className="text-amber-200/90 font-medium">+ Piagam Penghargaan Kehormatan</div>
                </div>
              </div>
            </ScrollReveal>

            {/* Juara 3 — Perunggu (KANAN di desktop) */}
            <ScrollReveal direction="up" delay={200} className="order-3 md:order-3 h-full">
              <div className="p-8 rounded-3xl bg-gradient-to-b from-amber-950/50 via-emerald-950/50 to-black/70 border-2 border-amber-600/80 shadow-2xl shadow-amber-700/10 text-center space-y-5 hover:-translate-y-2 hover:shadow-amber-600/25 transition-all duration-300 shimmer-sweep group relative overflow-hidden h-full flex flex-col justify-between">
                <div className="absolute top-0 right-0 w-28 h-28 bg-gradient-to-bl from-amber-600/20 to-transparent pointer-events-none rounded-bl-full" />

                <div className="space-y-5">
                  <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-600 via-amber-700 to-amber-900 text-amber-100 mx-auto flex items-center justify-center font-black shadow-xl shadow-amber-800/30 group-hover:scale-105 group-hover:rotate-3 transition-transform duration-300">
                    <Award className="w-10 h-10 text-amber-100" />
                  </div>
                  <div className="relative z-10">
                    <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-300 px-3 py-1 rounded-full bg-amber-950/80 border border-amber-600/40 inline-block">
                      Peringkat III
                    </span>
                    <h3 className="text-3xl font-black text-white mt-2">Juara 3</h3>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-black/40 border border-amber-600/30 text-xs text-amber-200 space-y-1 relative z-10">
                  <div className="font-extrabold text-white text-sm">Medali Perunggu</div>
                  <div className="text-amber-300/80 font-medium">+ Piagam Penghargaan Resmi</div>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* ========================================================================= */}
          {/* BARIS 3: JUARA HARAPAN 1 & 2 DAN E-CERTIFICATE SELURUH PESERTA */}
          {/* ========================================================================= */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Juara Harapan 1 & 2 */}
            <ScrollReveal direction="up" delay={100}>
              <div className="p-6 sm:p-7 rounded-3xl glass-panel-dark hover:-translate-y-1.5 hover:border-[#A7F3D0]/50 hover:shadow-xl transition-all duration-300 group border border-emerald-500/20 flex flex-col justify-between space-y-4 h-full">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-[#A7F3D0] text-xs font-bold">
                      <Sparkles className="w-3.5 h-3.5 text-[#A7F3D0] group-hover:rotate-12 transition-transform" />
                      <span>Apresiasi Finalis</span>
                    </div>
                    <span className="text-xs text-emerald-300/70 font-semibold">Babak Final</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white">Juara Harapan 1 & 2</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Mendapatkan <strong>Medali Akrilik</strong> serta Piagam Penghargaan resmi dari Panitia Pusat OGSO.
                  </p>
                </div>
                <div className="pt-3 border-t border-emerald-900/40 flex items-center gap-2 text-xs text-[#A7F3D0] font-medium">
                  <Award className="w-4 h-4 text-[#A7F3D0] shrink-0" />
                  <span>Medali Akrilik Eksklusif + Piagam Penghargaan</span>
                </div>
              </div>
            </ScrollReveal>

            {/* E-Certificate Seluruh Peserta */}
            <ScrollReveal direction="up" delay={200}>
              <div className="p-6 sm:p-7 rounded-3xl glass-panel-dark hover:-translate-y-1.5 hover:border-emerald-400/50 hover:shadow-xl transition-all duration-300 group border border-emerald-500/20 flex flex-col justify-between space-y-4 h-full">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                      <FileText className="w-3.5 h-3.5 text-emerald-300 group-hover:scale-110 transition-transform" />
                      <span>Seluruh Peserta</span>
                    </div>
                    <span className="text-xs text-emerald-300/70 font-semibold">Semua Babak</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white">E-Certificate Seluruh Peserta</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Setiap santri peserta resmi mendapatkan <strong>e-certificate keikutsertaan</strong> yang didistribusikan melalui pembimbing kampus.
                  </p>
                </div>
                <div className="pt-3 border-t border-emerald-900/40 flex items-center gap-2 text-xs text-emerald-300 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span>Sertifikat Digital Resmi dengan Verifikasi Keabsahan</span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 06.2 — SURAT KEPUTUSAN PEMENANG OGSO 2026 (PDF RESMI)             */}
      {/* ========================================================================= */}
      <OfficialWinnerDecreeSection />

      {/* ========================================================================= */}
      {/* SECTION 06.3 — OFFICIAL WINNER REVEAL (LOCKED / UNLOCKED PER PERIOD)     */}
      {/* ========================================================================= */}
      <PublicWinnerRevealSection />

      {/* ========================================================================= */}
      {/* SECTION 06.5 — HALL OF FAME PREVIEW (Compact Executive Standings)         */}
      {/* ========================================================================= */}
      <section className="py-16 sm:py-20 bg-gradient-to-b from-[#0C241B] to-[#071510] text-white border-b border-emerald-900/40 relative overflow-hidden">
        {/* Luminous Glow */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-10">
          <ScrollReveal direction="up" delay={0}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-xs font-bold text-[#A7F3D0]">
                  <Trophy className="w-3.5 h-3.5 text-[#D5C49A]" />
                  <span>
                    OGSO Hall of Fame • Secara Keseluruhan
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-sans">
                  Klasemen Prestasi Antar-Kampus Sepanjang Masa
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100/80 max-w-xl leading-relaxed">
                  Rekapitulasi resmi perolehan medali dan poin olimpiade sains Kulliyatu-l-Mu’allimin Al-Islamiyah seluruh pondok cabang Gontor.
                </p>
              </div>

              <Link
                to="/hall-of-fame"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs text-[#0C241B] bg-gradient-to-r from-[#A7F3D0] to-[#86EFAC] hover:opacity-90 transition-all self-start sm:self-auto shrink-0 shadow-md cursor-pointer"
              >
                <span>Jelajahi Hall of Fame</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>

          {/* Top 3 Campuses Podiums (Olympic Layout: Juara 2 Kiri, Juara 1 Tengah Elevated, Juara 3 Kanan) */}
          {hofOverview.topThreeCampuses.length > 0 &&
            hofOverview.topThreeCampuses.some((c) => c.total_points > 0) ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end pt-4">
              {(() => {
                const first = hofOverview.topThreeCampuses[0]
                const second = hofOverview.topThreeCampuses[1]
                const third = hofOverview.topThreeCampuses[2]

                const podiumList = [
                  { campus: second, rank: 2, label: '🥈 Peringkat #2', subtitle: 'Runner-Up 1', orderClass: 'order-2 md:order-1', delay: 100 },
                  { campus: first, rank: 1, label: '👑 Peringkat #1', subtitle: 'Juara Umum Kontingen', orderClass: 'order-1 md:order-2 md:-mt-8 md:scale-105 z-10', delay: 0 },
                  { campus: third, rank: 3, label: '🥉 Peringkat #3', subtitle: 'Runner-Up 2', orderClass: 'order-3 md:order-3', delay: 200 },
                ].filter((p): p is { campus: NonNullable<typeof p.campus>; rank: number; label: string; subtitle: string; orderClass: string; delay: number } => Boolean(p.campus))

                return podiumList.map((p) => {
                  const c = p.campus
                  const isGold = p.rank === 1
                  const isSilver = p.rank === 2

                  return (
                    <ScrollReveal
                      key={c.campus}
                      direction="up"
                      delay={p.delay}
                      className={p.orderClass}
                    >
                      <Link
                        to={`/hall-of-fame/kampus/${c.campusSlug}`}
                        className={cn(
                          'group p-6 sm:p-7 rounded-3xl luxury-card-dark transition-all duration-500 border flex flex-col justify-between space-y-5 cursor-pointer relative overflow-hidden shimmer-sweep h-full',
                          isGold
                            ? 'bg-gradient-to-b from-amber-950/60 via-emerald-950/95 to-[#071711] border-2 border-amber-400 shadow-2xl shadow-amber-500/25 hover:shadow-amber-400/40 hover:-translate-y-2'
                            : isSilver
                              ? 'bg-gradient-to-b from-slate-900/70 via-emerald-950/80 to-[#0A1E17] border border-slate-300/70 shadow-xl hover:border-slate-200 hover:-translate-y-1.5'
                              : 'bg-gradient-to-b from-amber-950/40 via-emerald-950/70 to-[#0A1E17] border border-amber-600/60 shadow-xl hover:border-amber-400/80 hover:-translate-y-1.5'
                        )}
                      >
                        {isGold && (
                          <div className="absolute top-0 right-0 w-32 h-32 bg-radial from-amber-400/30 to-transparent pointer-events-none rounded-bl-full animate-glow-pulse" />
                        )}

                        <div className="flex items-center justify-between">
                          <span
                            className={cn(
                              'px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-md flex items-center gap-1.5',
                              isGold
                                ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-amber-950 shadow-amber-500/30 animate-pulse'
                                : isSilver
                                  ? 'bg-gradient-to-r from-slate-100 to-slate-300 text-slate-800'
                                  : 'bg-gradient-to-r from-amber-200 to-amber-400 text-amber-950'
                            )}
                          >
                            {p.label}
                          </span>
                          <span className="text-xs font-mono text-emerald-300 font-extrabold px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 shadow-inner">
                            {c.total_points} Poin
                          </span>
                        </div>

                        <div className="space-y-3">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400/80">
                            {p.subtitle}
                          </div>
                          <h3 className={cn(
                            'font-black text-white group-hover:text-[#A7F3D0] transition-colors leading-tight',
                            isGold ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                          )}>
                            {c.campus}
                          </h3>
                          <div className="text-xs text-emerald-200/90 mt-2.5 flex items-center gap-2 font-medium bg-emerald-950/60 px-3.5 py-2 rounded-2xl border border-emerald-800/40">
                            <span>🥇 {c.gold}</span>
                            <span>🥈 {c.silver}</span>
                            <span>🥉 {c.bronze}</span>
                            <span className="text-emerald-500/40">|</span>
                            <span>H1: {c.honorable_1}</span>
                            <span>H2: {c.honorable_2}</span>
                          </div>
                        </div>

                        <div className="pt-3.5 border-t border-emerald-900/60 flex items-center justify-between text-xs font-bold text-[#A7F3D0] group-hover:text-emerald-300">
                          <span>Buka Profil Kontingen</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1.5" />
                        </div>
                      </Link>
                    </ScrollReveal>
                  )
                })
              })()}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-emerald-950/30 border border-emerald-800/40 text-center space-y-2">
              <Trophy className="w-8 h-8 text-[#D5C49A] mx-auto opacity-80" />
              <div className="text-sm font-bold text-white">
                Hasil Klasemen Sedang Direkapitulasi
              </div>
              <p className="text-xs text-emerald-200/70 max-w-md mx-auto">
                Peringkat analitik resmi akan ditampilkan segera setelah seluruh hasil babak final disahkan oleh Panitia Pusat OGSO.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 07 — LEARNING RESOURCES (Silabus & Bank Soal Gateway) */}
      {/* ========================================================================= */}
      <section className="relative py-20 lg:py-28 bg-gradient-to-b from-[#F5F8F4] via-emerald-50/40 to-[#F5F8F4] border-b border-emerald-950/10 overflow-hidden">
        {/* Layered anti-flat backdrop */}
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 bg-emerald-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 -left-24 w-80 h-80 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5 text-[#166534]" />
                <span>Sumber Pembelajaran</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0C241B]">
                Silabus Resmi & Bank Soal Kompetisi
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Pelajari silabus pembelajaran Kulliyatu-l-Mu’allimin Al-Islamiyah dan unduh arsip soal latihan untuk mempersiapkan santri kontingen secara optimal.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Card 1: Silabus */}
            <ScrollReveal direction="left" delay={100}>
              <div className="p-8 sm:p-10 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-emerald-500 hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 flex flex-col justify-between space-y-6 shimmer-sweep group relative overflow-hidden h-full">
                <BookOpen className="absolute -right-6 -bottom-6 w-44 h-44 text-emerald-600/5 group-hover:text-emerald-600/15 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 pointer-events-none" />

                <div className="space-y-4 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-[#166534] flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:bg-[#166534] group-hover:text-white transition-all duration-300">
                    <BookOpen className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-[#0C241B] group-hover:text-[#166534] transition-colors">Silabus Resmi Jenjang 1–5</h3>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      Cakupan kurikulum Matematika, Fisika, Biologi, dan Kimia
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Disusun terstruktur per jenjang kelas santri dengan rincian topik inti per bidang studi. Dilengkapi dokumen silabus resmi format Excel & PDF untuk memudahkan pembimbing kontingen.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <span className="text-[11px] font-semibold bg-[#F5F8F4] text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                      Jenjang 1 (Kelas 1)
                    </span>
                    <span className="text-[11px] font-semibold bg-[#F5F8F4] text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                      Jenjang 2 (Kelas 2)
                    </span>
                    <span className="text-[11px] font-semibold bg-[#F5F8F4] text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                      Jenjang 3 (1 Int & 3)
                    </span>
                    <span className="text-[11px] font-semibold bg-[#F5F8F4] text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                      Jenjang 4 (3 Int & 4)
                    </span>
                    <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-md border border-emerald-200">
                      Jenjang 5 (Kelas 5 + Kimia)
                    </span>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 flex items-center justify-between relative z-10">
                  <Link
                    to="/materi/silabus"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs text-white bg-[#166534] hover:bg-[#14532D] shadow-md hover:shadow-lg transition-all group"
                  >
                    <span>Buka Silabus Interaktif</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <a
                    href="/documents/Silabus_OGSO_2026.pdf"
                    download="Silabus_OGSO_2026.pdf"
                    className="text-xs font-bold text-[#166534] hover:underline flex items-center gap-1.5 p-2 rounded-lg hover:bg-emerald-50 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Unduh PDF</span>
                  </a>
                </div>
              </div>
            </ScrollReveal>

            {/* Card 2: Bank Soal */}
            <ScrollReveal direction="right" delay={200}>
              <div className="p-8 sm:p-10 rounded-3xl bg-white border border-emerald-900/10 shadow-xs hover:border-amber-500 hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 flex flex-col justify-between space-y-6 shimmer-sweep group relative overflow-hidden h-full">
                <Archive className="absolute -right-6 -bottom-6 w-44 h-44 text-amber-600/5 group-hover:text-amber-600/15 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 pointer-events-none" />

                <div className="space-y-4 relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center shadow-sm group-hover:scale-110 group-hover:bg-amber-700 group-hover:text-white transition-all duration-300">
                    <Archive className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-[#0C241B] group-hover:text-amber-950 transition-colors">Bank Soal Babak Penyisihan & Final</h3>
                    <p className="text-xs text-slate-500 mt-1 font-medium">
                      Koleksi arsip naskah soal latihan tahunan resmi
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Kumpulan soal olimpiade terverifikasi dari periode-periode kompetisi sebelumnya. Tersedia untuk Babak Penyisihan dan Babak Final pada masing-masing tingkatan jenjang.
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <span className="text-[11px] font-semibold bg-amber-50 text-amber-900 px-2.5 py-1 rounded-md border border-amber-200">
                      Soal Isian Singkat
                    </span>
                    <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-md border border-emerald-200">
                      Babak Penyisihan
                    </span>
                    <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-900 px-2.5 py-1 rounded-md border border-emerald-200">
                      Babak Final
                    </span>
                    <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
                      Format Dokumen Resmi
                    </span>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-100 flex items-center justify-between relative z-10">
                  <Link
                    to="/materi/bank-soal"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs text-white bg-[#166534] hover:bg-[#14532D] shadow-md hover:shadow-lg transition-all group"
                  >
                    <span>Akses Bank Soal</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <Link
                    to="/participant"
                    className="text-xs font-bold text-slate-700 hover:text-[#166534] flex items-center gap-1.5 p-2 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    <Trophy className="w-3.5 h-3.5 text-[#D5C49A]" />
                    <span>Daftar Pemenang</span>
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 08 — HOW TO REGISTER (Mekanisme Pendaftaran Kolektif) */}
      {/* ========================================================================= */}
      <section className="relative py-20 lg:py-28 bg-gradient-to-b from-white via-slate-50/70 to-white border-b border-emerald-950/10 overflow-hidden">
        {/* Anti-flat ambient mesh */}
        <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />
        <div className="absolute top-10 left-1/4 w-72 h-72 bg-emerald-300/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-1/4 w-72 h-72 bg-teal-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold uppercase tracking-wider">
                <span>Alur Administrasi</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0C241B]">
                Mekanisme Pendaftaran Kolektif Kontingen
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Pendaftaran peserta dilakukan <strong>secara eksklusif dan kolektif</strong> oleh Admin Kampus resmi melalui portal administrasi OGSOreg.
              </p>
            </div>
          </ScrollReveal>

          <div className="relative mb-12">
            {/* Desktop Connector Line */}
            <div className="hidden md:block absolute top-10 left-12 right-12 h-0.5 border-t-2 border-dashed border-emerald-300 pointer-events-none z-0" />

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4.5 relative z-10">
              {/* Step 1 */}
              <ScrollReveal direction="up" delay={50}>
                <div className="p-6 rounded-3xl bg-[#F5F8F4] border border-emerald-900/10 hover:border-emerald-500 hover:bg-white hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 relative group overflow-hidden h-full">
                  <div className="w-10 h-10 rounded-2xl bg-[#166534] text-white font-black text-sm flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-emerald-600 transition-all duration-300">
                    01
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Seleksi Internal Kampus</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pimpinan dan pembimbing kampus menyeleksi 20 santri terbaik (tepat 4 santri per jenjang 1 s/d 5).
                  </p>
                </div>
              </ScrollReveal>

              {/* Step 2 */}
              <ScrollReveal direction="up" delay={100}>
                <div className="p-6 rounded-3xl bg-[#F5F8F4] border border-emerald-900/10 hover:border-emerald-500 hover:bg-white hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 relative group overflow-hidden h-full">
                  <div className="w-10 h-10 rounded-2xl bg-[#166534] text-white font-black text-sm flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-emerald-600 transition-all duration-300">
                    02
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Login Admin Kampus</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Admin Kampus login ke portal OGSOreg menggunakan akun resmi terverifikasi kampus masing-masing.
                  </p>
                </div>
              </ScrollReveal>

              {/* Step 3 */}
              <ScrollReveal direction="up" delay={150}>
                <div className="p-6 rounded-3xl bg-[#F5F8F4] border border-emerald-900/10 hover:border-emerald-500 hover:bg-white hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 relative group overflow-hidden h-full">
                  <div className="w-10 h-10 rounded-2xl bg-[#166534] text-white font-black text-sm flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-emerald-600 transition-all duration-300">
                    03
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Input / Impor Data</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Admin mengunggah berkas Excel data delegasi atau menginput langsung santri peserta ke sistem.
                  </p>
                </div>
              </ScrollReveal>

              {/* Step 4 */}
              <ScrollReveal direction="up" delay={200}>
                <div className="p-6 rounded-3xl bg-[#F5F8F4] border border-emerald-900/10 hover:border-emerald-500 hover:bg-white hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 relative group overflow-hidden h-full">
                  <div className="w-10 h-10 rounded-2xl bg-[#166534] text-white font-black text-sm flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-emerald-600 transition-all duration-300">
                    04
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Validasi & Kirim</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sistem memvalidasi kecocokan jenjang dan kelas, kuota kampus, lalu Admin mengirimkan pendaftaran.
                  </p>
                </div>
              </ScrollReveal>

              {/* Step 5 */}
              <ScrollReveal direction="up" delay={250}>
                <div className="p-6 rounded-3xl bg-[#F5F8F4] border border-emerald-900/10 hover:border-emerald-500 hover:bg-white hover:-translate-y-2 hover:shadow-xl transition-all duration-300 space-y-3.5 relative group overflow-hidden h-full">
                  <div className="w-10 h-10 rounded-2xl bg-[#166534] text-white font-black text-sm flex items-center justify-center shadow-md group-hover:scale-110 group-hover:bg-emerald-600 transition-all duration-300">
                    05
                  </div>
                  <h3 className="font-bold text-base text-[#0C241B] group-hover:text-[#166534] transition-colors">Sinkronisasi Moodle</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Panitia Pusat memverifikasi dan memproses akun CBT Moodle LMS untuk pelaksanaan olimpiade.
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </div>

          {/* Important Notice & CTA (Elevated Card) */}
          <ScrollReveal direction="zoom" delay={150}>
            <div className="p-8 sm:p-10 rounded-3xl bg-gradient-to-br from-[#0C241B] via-[#0E3527] to-[#0A1E17] text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl hover:shadow-2xl transition-all duration-300 shimmer-sweep">
              <div className="space-y-2 text-center md:text-left max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#A7F3D0]">
                  <ShieldCheck className="w-4 h-4 text-[#A7F3D0]" />
                  <span>Pemberitahuan Penting untuk Santri & Wali Santri:</span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed">
                  Tidak tersedia formulir pendaftaran perorangan secara publik. Semua santri peserta wajib dikoordinasikan langsung melalui pembimbing/Admin Kampus Pondok Modern Darussalam Gontor di kampus masing-masing.
                </p>
              </div>

              <Link
                to="/login"
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-xl font-bold text-xs text-[#0C241B] bg-gradient-to-r from-[#A7F3D0] via-[#86EFAC] to-[#4ADE80] hover:from-[#86EFAC] hover:to-[#22C55E] shrink-0 shadow-lg shadow-emerald-950/60 hover:-translate-y-0.5 transition-all duration-300"
              >
                <LogIn className="w-4 h-4" />
                <span>Login Admin Kampus</span>
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SECTION 09 — FAQ ACCORDION (Verified Official JUKLAK Information) */}
      {/* ========================================================================= */}
      <section className="relative py-20 lg:py-28 bg-gradient-to-b from-[#F5F8F4] via-emerald-50/30 to-[#F5F8F4] border-b border-emerald-950/10 overflow-hidden">
        {/* Anti-flat subtle ambient patterns */}
        <div className="absolute inset-0 bg-dot-pattern opacity-40 pointer-events-none" />
        <div className="absolute top-10 right-10 w-72 h-72 bg-emerald-300/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 left-10 w-72 h-72 bg-teal-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollReveal direction="up" delay={0}>
            <div className="text-center space-y-3 mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-[#166534] text-xs font-bold uppercase tracking-wider">
                <HelpCircle className="w-3.5 h-3.5 text-[#166534]" />
                <span>Tanya Jawab</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0C241B]">
                Pertanyaan yang Sering Diajukan (FAQ)
              </h2>
              <p className="text-sm text-slate-600">
                Jawaban resmi seputar ketentuan pelaksanaan, teknis olimpiade, dan partisipasi santri.
              </p>
            </div>
          </ScrollReveal>

          <div className="space-y-3.5">
            {content.faq.map((item, idx) => {
              const isOpen = openFaqIndex === idx
              return (
                <ScrollReveal key={idx} direction="up" delay={idx * 30}>
                  <div
                    className={cn(
                      'rounded-2xl bg-white border transition-all duration-300 overflow-hidden',
                      isOpen
                        ? 'border-[#166534] border-l-4 shadow-md bg-emerald-50/15'
                        : 'border-emerald-900/10 shadow-xs hover:border-emerald-400/50 hover:shadow-sm'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full p-5 text-left flex items-center justify-between gap-4 focus:outline-none cursor-pointer"
                      aria-expanded={isOpen}
                    >
                      <span className={cn('font-bold text-sm sm:text-base transition-colors', isOpen ? 'text-[#166534]' : 'text-[#0C241B]')}>
                        {item.question}
                      </span>
                      <div
                        className={cn(
                          'w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300',
                          isOpen ? 'rotate-180 bg-[#166534] text-white shadow-sm' : 'bg-[#F5F8F4] text-slate-500'
                        )}
                      >
                        <ChevronDown
                          className={cn('w-4 h-4', isOpen ? 'text-white' : 'text-slate-600')}
                        />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3.5 animate-in fade-in duration-200">
                        {item.answer}
                      </div>
                    )}
                  </div>
                </ScrollReveal>
              )
            })}
          </div>

          <ScrollReveal direction="up" delay={150}>
            <div className="mt-10 p-6 rounded-2xl bg-emerald-950/10 border border-emerald-900/10 text-center space-y-2">
              <div className="text-xs font-bold text-[#166534]">Memiliki pertanyaan lebih lanjut?</div>
              <p className="text-xs text-slate-600">
                Silakan hubungi Narahubung Panitia Pelaksana OGSO 1448/2026 melalui WhatsApp:{' '}
                <a
                  href={getWhatsAppLink('6282332914996')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-[#166534] underline"
                >
                  +62 823-3291-4996 (Ust. Sigap Dwi Aminullah, S.Ag.)
                </a>
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Floating Back to Top Button */}
      <ScrollToTopButton />
    </div>
  )
}
