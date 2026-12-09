import React, { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  Trophy,
  Award,
  Sparkles,
  Download,
  Eye,
  Plus,
  Search,
  ArrowLeft,
  X,
  FileCheck,
  QrCode,
  ExternalLink,
  Edit2,
  Trash2,
  AlertCircle,
  ShieldAlert,
  Layers,
  LayoutGrid,
  FileSpreadsheet,
  RefreshCw,
  Lock,
  Unlock,
  History,
  ShieldCheck,
  UserCheck,
  Upload,
  FileText,
} from 'lucide-react'
import { PageHeader } from '../components/ui/PageHeader'
import { Button } from '../components/ui/Button'
import { SectionCard } from '../components/ui/SectionCard'
import { EmptyState } from '../components/feedback/EmptyState'
import { useAuth } from '../context/AuthContext'
import { WinnerImportModal } from '../components/winners/WinnerImportModal'
import { WinnerRevealBoard } from '../components/winners/WinnerRevealBoard'
import {
  participantPeriodService,
  LEGACY_LOMBA_OPTIONS,
  AWARD_OPTIONS,
  getAwardRank,
  normalizeCategoryName,
  isPeriodLegacyYear,
  type CompetitionPeriod,
  type PeriodWinner,
  type PeriodCertificate,
} from '../services/participantPeriodService'
import {
  winnerPublicationService,
  isChampionAward,
  type WinnerPublicationAuditLog,
} from '../services/winnerPublicationService'
import { certificatePdfService, formatFileSize } from '../services/certificatePdfService'
import { studentRepository, CANONICAL_INSTITUTION_ID } from '../services/studentRepository'
import { KAMPUS_OPTIONS, type StudentKampus } from '../types/campus'
import type { Student, StudentJenjang } from '../types/student'

export const PeriodDetailPage: React.FC = () => {
  const { periodId } = useParams<{ periodId: string }>()
  const navigate = useNavigate()
  const { isSuperAdmin, assignedCampus, appProfile } = useAuth()

  const canManageWinnerRecord = (w?: PeriodWinner | null) =>
    isSuperAdmin || (Boolean(assignedCampus) && (!w || w.campus === assignedCampus))
  const canAddWinner = isSuperAdmin || Boolean(assignedCampus)

  // Lazy initial state so data is ready on first render
  const [period, setPeriod] = useState<CompetitionPeriod | null>(() =>
    periodId ? participantPeriodService.getPeriodById(periodId) : null
  )
  const [activeTab, setActiveTab] = useState<'winners' | 'winner_certs' | 'participant_certs'>('winners')

  // Data states initialized synchronously from service
  const [winners, setWinners] = useState<PeriodWinner[]>(() =>
    periodId ? participantPeriodService.getWinners(periodId) : []
  )
  const [winnerCerts, setWinnerCerts] = useState<PeriodCertificate[]>(() =>
    periodId ? participantPeriodService.getCertificates(periodId, 'winner') : []
  )
  const [participantCerts, setParticipantCerts] = useState<PeriodCertificate[]>(() =>
    periodId ? participantPeriodService.getCertificates(periodId, 'participant') : []
  )

  // Multi-select & view mode for winners
  const [selectedWinnerIds, setSelectedWinnerIds] = useState<string[]>([])
  const [winnerViewMode, setWinnerViewMode] = useState<'by_lomba' | 'flat'>('by_lomba')

  // Determine if period is legacy (<= 2025: belum ada jenjang, kategori dropdown)
  const isLegacyPeriod = period
    ? Number(period.year) <= 2025 || (period.name && (period.name.includes('2025') || period.name.includes('2024') || period.name.includes('2023')))
    : false

  // Filters
  const [search, setSearch] = useState('')
  const [campusFilter, setCampusFilter] = useState<string>('all')
  const [jenjangFilter, setJenjangFilter] = useState<string>('all')
  const [lombaFilter, setLombaFilter] = useState<string>('all')
  const [awardFilter, setAwardFilter] = useState<string>('all')

  // Modals
  const [isAddWinnerModalOpen, setIsAddWinnerModalOpen] = useState(false)
  const [isImportWinnerModalOpen, setIsImportWinnerModalOpen] = useState(false)
  const [editingWinner, setEditingWinner] = useState<PeriodWinner | null>(null)
  const [previewCert, setPreviewCert] = useState<PeriodCertificate | null>(null)
  const [isPreviewWinnersOpen, setIsPreviewWinnersOpen] = useState(false)

  // Upload PDF Certificate Modal (Super Admin Only)
  const [isUploadCertModalOpen, setIsUploadCertModalOpen] = useState(false)
  const [uploadCertType, setUploadCertType] = useState<'winner' | 'participant'>('winner')
  const [uploadCertCampus, setUploadCertCampus] = useState<StudentKampus>('Gontor 1')
  const [uploadCertRecipient, setUploadCertRecipient] = useState('')
  const [uploadCertNisn, setUploadCertNisn] = useState('')
  const [uploadCertJenjang, setUploadCertJenjang] = useState('Jenjang 1')
  const [uploadCertAwardTitle, setUploadCertAwardTitle] = useState('')
  const [uploadCertFile, setUploadCertFile] = useState<File | null>(null)
  const [uploadCertError, setUploadCertError] = useState<string | null>(null)
  const [isUploadingCert, setIsUploadingCert] = useState(false)
  const [uploadParticipantQuery, setUploadParticipantQuery] = useState('')

  // Publication Control & Audit Log (Super Admin only for lock/unlock)
  const [allPeriods, setAllPeriods] = useState<CompetitionPeriod[]>(() =>
    participantPeriodService.getPeriods()
  )
  const [pubConfirmAction, setPubConfirmAction] = useState<'LOCK' | 'UNLOCK' | null>(null)
  const [pubReason, setPubReason] = useState('')
  const [isTogglingPub, setIsTogglingPub] = useState(false)
  const [pubFeedback, setPubFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null)
  const [auditLogs, setAuditLogs] = useState<WinnerPublicationAuditLog[]>([])
  const [showAuditLogs, setShowAuditLogs] = useState(false)

  // Winner Form + Participant Picker
  const [winnerPeriodId, setWinnerPeriodId] = useState<string>(periodId || '')
  const [participantSearch, setParticipantSearch] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState<string>('')
  const [winnerName, setWinnerName] = useState('')
  const [winnerNisn, setWinnerNisn] = useState('')
  const [winnerCampus, setWinnerCampus] = useState(assignedCampus || 'Gontor 1')
  const [winnerJenjang, setWinnerJenjang] = useState<StudentJenjang | string>('Jenjang 1')
  const [winnerAward, setWinnerAward] = useState('Juara 1')
  const [winnerCategory, setWinnerCategory] = useState('Matematika Terpadu')
  const [winnerScore, setWinnerScore] = useState<number | ''>(95)
  const [winnerFormError, setWinnerFormError] = useState<string | null>(null)
  const [isCloudSyncing, setIsCloudSyncing] = useState(false)
  const [syncStatusMsg, setSyncStatusMsg] = useState<string | null>(null)

  const loadPeriodData = () => {
    if (!periodId) return
    setAllPeriods(participantPeriodService.getPeriods())
    const p = participantPeriodService.getPeriodById(periodId)
    setPeriod(p)

    const wList = participantPeriodService.getWinners(periodId)
    setWinners(wList)

    const wCerts = participantPeriodService.getCertificates(periodId, 'winner')
    setWinnerCerts(wCerts)

    const pCerts = participantPeriodService.getCertificates(periodId, 'participant')
    setParticipantCerts(pCerts)

    if (isSuperAdmin) {
      winnerPublicationService.getAuditLogs(periodId).then(setAuditLogs).catch(() => {})
    }
  }

  useEffect(() => {
    loadPeriodData()
    // Auto sync on mount
    participantPeriodService.syncFromCloud().catch(() => {})

    const handleUpdate = () => {
      loadPeriodData()
    }

    window.addEventListener('ogsoreg_winners_updated', handleUpdate)
    window.addEventListener('ogsoreg_periods_updated', handleUpdate)
    window.addEventListener('ogsoreg_certificates_updated', handleUpdate)
    window.addEventListener('ogsoreg_winner_publication_updated', handleUpdate)

    return () => {
      window.removeEventListener('ogsoreg_winners_updated', handleUpdate)
      window.removeEventListener('ogsoreg_periods_updated', handleUpdate)
      window.removeEventListener('ogsoreg_certificates_updated', handleUpdate)
      window.removeEventListener('ogsoreg_winner_publication_updated', handleUpdate)
    }
  }, [periodId, isSuperAdmin])

  const registeredParticipants = useMemo(() => {
    const all = studentRepository.getRawStore(CANONICAL_INSTITUTION_ID)
    const scoped = isSuperAdmin ? all : all.filter((s) => s.kampus === assignedCampus)
    if (!participantSearch.trim()) return scoped.slice(0, 25)
    const q = participantSearch.toLowerCase().trim()
    return scoped
      .filter(
        (s) =>
          s.full_name.toLowerCase().includes(q) ||
          s.username.toLowerCase().includes(q) ||
          (s.kampus && s.kampus.toLowerCase().includes(q))
      )
      .slice(0, 25)
  }, [participantSearch, isSuperAdmin, assignedCampus, isAddWinnerModalOpen])

  const handleSelectParticipant = (student: Student) => {
    setSelectedStudentId(student.id)
    setWinnerName(student.full_name)
    setWinnerNisn(student.username || '')
    if (isSuperAdmin && student.kampus) {
      setWinnerCampus(student.kampus as StudentKampus)
    }
    if (!isLegacyPeriod && student.jenjang) {
      setWinnerJenjang(student.jenjang)
    }
    const studentBidang =
      (student.custom_fields?.bidang as string) ||
      (student.custom_fields?.lomba as string) ||
      ''
    if (studentBidang) {
      setWinnerCategory(studentBidang)
    }
  }

  const handleConfirmPublicationToggle = async () => {
    if (!period || !pubConfirmAction) return
    setIsTogglingPub(true)
    setPubFeedback(null)
    const targetStatus = pubConfirmAction === 'UNLOCK' ? 'UNLOCKED' : 'LOCKED'
    const res = await winnerPublicationService.setPeriodRevealStatus({
      periodId: period.id,
      newStatus: targetStatus,
      actorProfile: appProfile,
      reason: pubReason,
    })
    setIsTogglingPub(false)
    setPubConfirmAction(null)
    setPubReason('')

    if (!res.success) {
      setPubFeedback({
        type: 'error',
        msg: res.error || 'Gagal mengubah status publikasi pemenang.',
      })
      return
    }

    setPubFeedback({
      type: 'success',
      msg:
        targetStatus === 'UNLOCKED'
          ? `Pengumuman pemenang ${period.name} resmi DIBUKA (UNLOCKED) untuk publik.`
          : `Pengumuman pemenang ${period.name} kembali DIKUNCI (LOCKED) dari publik.`,
    })
    loadPeriodData()
  }

  const handleManualSync = async () => {
    setIsCloudSyncing(true)
    setSyncStatusMsg(null)
    try {
      const res = await participantPeriodService.forceFullCloudSync()
      loadPeriodData()
      setSyncStatusMsg(`Sinkronisasi Cloud Berhasil: ${res.winners} pemenang & ${res.periods} periode siap di semua device.`)
      setTimeout(() => setSyncStatusMsg(null), 5000)
    } catch (err: any) {
      alert(`Gagal sinkronisasi ke cloud: ${err?.message || 'Koneksi terganggu'}`)
    } finally {
      setIsCloudSyncing(false)
    }
  }

  // Filter logic
  const filterList = <
    T extends {
      recipient_name?: string
      student_name?: string
      campus: string
      jenjang?: string
      category?: string
      award_title?: string
      award?: string
    }
  >(
    list: T[]
  ) => {
    return (list || []).filter((item) => {
      if (!item) return false
      const name = item.recipient_name || item.student_name || ''
      if (search && !name.toLowerCase().includes(search.toLowerCase())) return false
      if (campusFilter !== 'all' && item.campus !== campusFilter) return false
      if (!isLegacyPeriod && jenjangFilter !== 'all' && item.jenjang !== jenjangFilter) return false
      if (isLegacyPeriod && lombaFilter !== 'all') {
        const cat = normalizeCategoryName(item.category || item.award_title || '').toLowerCase()
        if (!cat.includes(lombaFilter.toLowerCase())) return false
      }
      if (awardFilter !== 'all') {
        const a = (item.award || item.award_title || '').toLowerCase()
        if (!a.includes(awardFilter.toLowerCase())) return false
      }
      return true
    })
  }

  const filteredWinners = filterList(winners)
  const filteredWinnerCerts = filterList(winnerCerts).filter(
    (c) => isSuperAdmin || !assignedCampus || c.campus === assignedCampus
  )
  const filteredParticipantCerts = filterList(participantCerts).filter(
    (c) => isSuperAdmin || !assignedCampus || c.campus === assignedCampus
  )

  // Always keep winners sorted by official rank order:
  // Juara 1 -> Juara 2 -> Juara 3 -> Juara Harapan 1 -> Juara Harapan 2
  const sortedWinners = [...filteredWinners].sort((a, b) => {
    const rankA = getAwardRank(a?.award)
    const rankB = getAwardRank(b?.award)
    if (rankA !== rankB) return rankA - rankB
    const catA = (a?.category || a?.jenjang || '').toLowerCase()
    const catB = (b?.category || b?.jenjang || '').toLowerCase()
    if (catA !== catB) return catA.localeCompare(catB)
    return (b?.score ?? 0) - (a?.score ?? 0)
  })

  const sortedWinnerCerts = [...filteredWinnerCerts].sort((a, b) => {
    const rankA = getAwardRank(a?.award_title)
    const rankB = getAwardRank(b?.award_title)
    if (rankA !== rankB) return rankA - rankB
    const nameA = a?.recipient_name || (a as unknown as { student_name?: string })?.student_name || ''
    const nameB = b?.recipient_name || (b as unknown as { student_name?: string })?.student_name || ''
    return nameA.localeCompare(nameB)
  })

  // Group sorted winners by category (Bidang Lomba)
  const groupedWinners = useMemo(() => {
    const groups: Record<string, PeriodWinner[]> = {}

    // In legacy periods (<= 2025), order categories by LEGACY_LOMBA_OPTIONS first
    if (isLegacyPeriod) {
      LEGACY_LOMBA_OPTIONS.forEach((opt) => {
        groups[opt] = []
      })
    }

    (sortedWinners || []).forEach((w) => {
      if (!w) return
      const cat = normalizeCategoryName(w.category)
      if (!groups[cat]) {
        groups[cat] = []
      }
      groups[cat].push(w)
    })

    // Filter by lombaFilter if selected
    if (lombaFilter !== 'all') {
      const filteredGroups: Record<string, PeriodWinner[]> = {}
      for (const [key, list] of Object.entries(groups)) {
        if (key.toLowerCase().includes(lombaFilter.toLowerCase())) {
          filteredGroups[key] = list
        }
      }
      return filteredGroups
    }

    // Only keep non-empty groups if not actively searching
    const result: Record<string, PeriodWinner[]> = {}
    for (const [key, list] of Object.entries(groups)) {
      if (list && list.length > 0) {
        result[key] = list
      }
    }

    return Object.keys(result).length > 0 ? result : groups
  }, [sortedWinners, isLegacyPeriod, lombaFilter])

  // Multi-select handlers
  const handleToggleSelectWinner = (id: string) => {
    setSelectedWinnerIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const handleToggleSelectCategory = (catWinners: PeriodWinner[]) => {
    const catIds = (catWinners || []).map((w) => w?.id).filter(Boolean) as string[]
    const allSelected = catIds.length > 0 && catIds.every((id) => selectedWinnerIds.includes(id))
    if (allSelected) {
      setSelectedWinnerIds((prev) => prev.filter((id) => !catIds.includes(id)))
    } else {
      setSelectedWinnerIds((prev) => Array.from(new Set([...prev, ...catIds])))
    }
  }

  const handleToggleSelectAll = () => {
    const allIds = (sortedWinners || []).map((w) => w?.id).filter(Boolean) as string[]
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedWinnerIds.includes(id))
    if (allSelected) {
      setSelectedWinnerIds([])
    } else {
      setSelectedWinnerIds(allIds)
    }
  }

  const handleBulkDeleteWinners = () => {
    if (!isSuperAdmin) {
      alert('Akses Ditolak: Hanya Super Admin yang berwenang menghapus data pemenang.')
      return
    }
    if (selectedWinnerIds.length === 0) return
    if (
      window.confirm(
        `Apakah Anda yakin ingin menghapus ${selectedWinnerIds.length} data pemenang yang dipilih? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      participantPeriodService.deleteMultipleWinners(selectedWinnerIds)
      setSelectedWinnerIds([])
      loadPeriodData()
    }
  }

  const getAwardBadgeClass = (award?: string) => {
    const norm = (award || '').toLowerCase()
    if (norm.includes('juara 1')) return 'bg-amber-100 text-amber-900 border-amber-300'
    if (norm.includes('juara 2')) return 'bg-slate-100 text-slate-800 border-slate-300'
    if (norm.includes('juara 3')) return 'bg-amber-50 text-amber-800 border-amber-200'
    if (norm.includes('harapan 1') || norm.includes('harapn 1')) return 'bg-emerald-50 text-emerald-800 border-emerald-200'
    if (norm.includes('harapan 2') || norm.includes('harapn 2')) return 'bg-sky-50 text-sky-800 border-sky-200'
    return 'bg-slate-50 text-slate-700 border-slate-200'
  }

  // Winner handlers (Super Admin: all campuses; Campus Admin: own campus only)
  const handleOpenAddWinner = () => {
    if (!canAddWinner) {
      alert('Akses Ditolak: Anda tidak memiliki izin menambah data pemenang.')
      return
    }
    setEditingWinner(null)
    setWinnerPeriodId(period?.id || periodId || '')
    setParticipantSearch('')
    setSelectedStudentId('')
    setWinnerName('')
    setWinnerNisn('')
    setWinnerCampus(assignedCampus || 'Gontor 1')
    setWinnerJenjang(isLegacyPeriod ? '' : 'Jenjang 1')
    setWinnerAward('Gold')
    setWinnerCategory(isLegacyPeriod ? 'IPA Shigor' : 'Matematika Terpadu')
    setWinnerScore(95)
    setWinnerFormError(null)
    setIsAddWinnerModalOpen(true)
  }

  const handleOpenEditWinner = (w: PeriodWinner) => {
    if (!canManageWinnerRecord(w)) {
      alert('Akses Ditolak: Anda hanya dapat mengedit data pemenang dari kampus Anda sendiri.')
      return
    }
    setEditingWinner(w)
    setWinnerPeriodId(w.period_id || period?.id || '')
    setParticipantSearch('')
    setSelectedStudentId('')
    setWinnerName(w.student_name)
    setWinnerNisn(w.nisn_username)
    setWinnerCampus(w.campus as StudentKampus)
    setWinnerJenjang(w.jenjang || '')
    setWinnerAward(w.award)
    setWinnerCategory(w.category)
    setWinnerScore(w.score !== undefined ? w.score : '')
    setWinnerFormError(null)
    setIsAddWinnerModalOpen(true)
  }

  const handleDeleteWinner = (id: string, name: string, winnerObj?: PeriodWinner) => {
    if (!canManageWinnerRecord(winnerObj)) {
      alert('Akses Ditolak: Anda hanya dapat menghapus data pemenang dari kampus Anda sendiri.')
      return
    }
    if (window.confirm(`Hapus data pemenang '${name}'?`)) {
      participantPeriodService.deleteWinner(id)
      participantPeriodService.uploadWinnersToCloud(participantPeriodService.getWinners()).catch(() => {})
      setSelectedWinnerIds((prev) => prev.filter((i) => i !== id))
      loadPeriodData()
    }
  }

  const handleSaveWinner = (e: React.FormEvent) => {
    e.preventDefault()
    if (!period) return
    if (!canAddWinner) {
      alert('Akses Ditolak: Anda tidak memiliki izin menyimpan data pemenang.')
      return
    }
    const effectiveCampus = isSuperAdmin ? winnerCampus : (assignedCampus || winnerCampus)
    if (!isSuperAdmin && effectiveCampus !== assignedCampus) {
      setWinnerFormError('Admin Kampus hanya dapat menambahkan pemenang untuk kampusnya sendiri.')
      return
    }
    if (!winnerName.trim()) {
      setWinnerFormError('Nama santri pemenang wajib diisi.')
      return
    }

    const targetPeriodId = winnerPeriodId || period.id
    participantPeriodService.saveWinner({
      id: editingWinner ? editingWinner.id : undefined,
      period_id: targetPeriodId,
      student_name: winnerName.trim(),
      nisn_username: winnerNisn.trim() || winnerName.toLowerCase().replace(/\s+/g, ''),
      campus: effectiveCampus,
      jenjang: isPeriodLegacyYear(targetPeriodId) ? undefined : (winnerJenjang as StudentJenjang),
      award: winnerAward,
      category: winnerCategory,
      score: winnerScore !== '' ? Number(winnerScore) : undefined,
    })
    participantPeriodService.uploadWinnersToCloud(participantPeriodService.getWinners()).catch(() => {})

    setIsAddWinnerModalOpen(false)
    setEditingWinner(null)
    setWinnerFormError(null)
    loadPeriodData()
  }

  const uploadCampusParticipants = useMemo(() => {
    const all = studentRepository.getRawStore(CANONICAL_INSTITUTION_ID)
    const byCampus = all.filter((s) => s.kampus === uploadCertCampus)
    if (!uploadParticipantQuery.trim()) return byCampus.slice(0, 15)
    const q = uploadParticipantQuery.toLowerCase().trim()
    return byCampus
      .filter(
        (s) =>
          s.full_name.toLowerCase().includes(q) ||
          s.username.toLowerCase().includes(q)
      )
      .slice(0, 15)
  }, [uploadCertCampus, uploadParticipantQuery])

  const handleOpenUploadCertModal = (type: 'winner' | 'participant') => {
    if (!isSuperAdmin) {
      alert('Akses Ditolak: Hanya Super Admin yang berwenang mengunggah PDF sertifikat.')
      return
    }
    setUploadCertType(type)
    setUploadCertCampus('Gontor 1')
    setUploadCertRecipient('')
    setUploadCertNisn('')
    setUploadCertJenjang(isLegacyPeriod ? '' : 'Jenjang 1')
    setUploadCertAwardTitle(
      type === 'winner' ? 'Sertifikat Pemenang OGSO' : 'Sertifikat Peserta OGSO'
    )
    setUploadCertFile(null)
    setUploadCertError(null)
    setUploadParticipantQuery('')
    setIsUploadCertModalOpen(true)
  }

  const handleUploadCertSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!period || !isSuperAdmin) return
    if (!uploadCertFile) {
      setUploadCertError('Silakan pilih berkas PDF sertifikat terlebih dahulu.')
      return
    }
    if (!uploadCertRecipient.trim()) {
      setUploadCertError('Nama penerima atau label sertifikat wajib diisi.')
      return
    }

    setIsUploadingCert(true)
    setUploadCertError(null)
    const res = await certificatePdfService.uploadCertificatePdf({
      file: uploadCertFile,
      periodId: period.id,
      certificateType: uploadCertType,
      campus: uploadCertCampus,
      recipientName: uploadCertRecipient.trim(),
      nisnUsername: uploadCertNisn.trim(),
      jenjang: isLegacyPeriod ? undefined : uploadCertJenjang,
      awardTitle: uploadCertAwardTitle.trim(),
      actorProfile: appProfile,
    })
    setIsUploadingCert(false)

    if (!res.success) {
      setUploadCertError(res.error || 'Gagal mengunggah PDF sertifikat.')
      return
    }

    setIsUploadCertModalOpen(false)
    setUploadCertFile(null)
    loadPeriodData()
  }

  // Download actual uploaded PDF (with strict campus isolation for Campus Admin)
  const handleDownloadPdf = async (cert: PeriodCertificate) => {
    const res = await certificatePdfService.downloadCertificatePdf(cert, appProfile)
    if (!res.success) {
      alert(res.error || 'Gagal mengunduh berkas PDF sertifikat.')
    }
  }

  const handleDeleteCert = async (cert: PeriodCertificate) => {
    if (!isSuperAdmin) {
      alert('Akses Ditolak: Hanya Super Admin yang berwenang menghapus sertifikat.')
      return
    }
    if (window.confirm(`Hapus sertifikat untuk '${cert.recipient_name}'? Tindakan ini tidak dapat dibatalkan.`)) {
      const res = await certificatePdfService.deleteCertificatePdf(cert, appProfile)
      if (!res.success) {
        alert(res.error || 'Gagal menghapus sertifikat.')
        return
      }
      loadPeriodData()
    }
  }

  if (!period) {
    return (
      <div className="py-12 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-amber-600 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Periode Tidak Ditemukan</h2>
        <Button variant="outline" size="sm" onClick={() => navigate('/participant/periode')}>
          Kembali ke Daftar Periode
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/participant/periode" className="hover:text-emerald-700 flex items-center gap-1 font-medium">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Semua Periode</span>
        </Link>
        <span>/</span>
        <span className="font-bold text-slate-800">{period.name}</span>
      </div>

      <PageHeader
        title={`${period.name} — Detail Periode Kompetisi`}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <span>Pelaksanaan: {period.description} ({period.year || (period.start_date ? new Date(period.start_date).getFullYear() : '')})</span>
            {isLegacyPeriod && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                Arsip &le; 2025: Format Tanpa Jenjang
              </span>
            )}
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/participant/results?periodId=${period.id}`)}
              leftIcon={<Trophy className="w-4 h-4 mr-1 text-amber-600" />}
              className="bg-amber-50/60 hover:bg-amber-100/70 border-amber-300 text-amber-900 font-semibold"
            >
              {isSuperAdmin ? 'Kelola Hasil & Kelulusan' : 'Lihat Hasil & Kelulusan'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isCloudSyncing}
              onClick={handleManualSync}
              leftIcon={<RefreshCw className={`w-4 h-4 mr-1 ${isCloudSyncing ? 'animate-spin text-emerald-600' : 'text-slate-600'}`} />}
              className="bg-white hover:bg-slate-50 border-slate-300 text-slate-700 font-medium"
              title="Sinkronkan data pemenang & periode ke Supabase Cloud"
            >
              {isCloudSyncing ? 'Menyinkronkan...' : 'Sinkronkan Cloud'}
            </Button>
            {isSuperAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsImportWinnerModalOpen(true)}
                leftIcon={<FileSpreadsheet className="w-4 h-4 mr-1 text-emerald-700" />}
                className="bg-emerald-50/60 hover:bg-emerald-100/70 border-emerald-300 text-emerald-900 font-semibold"
              >
                Impor Excel Juara
              </Button>
            )}
            {canAddWinner && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleOpenAddWinner}
                leftIcon={<Plus className="w-4 h-4 mr-1" />}
              >
                Tambah Data Juara
              </Button>
            )}
          </div>
        }
      />

      {/* ===================================================================== */}
      {/* WINNER REVEAL PUBLICATION CONTROL & AUDIT LOG PANEL                   */}
      {/* ===================================================================== */}
      {(() => {
        const revealStatus = period.winner_reveal_status === 'UNLOCKED' ? 'UNLOCKED' : 'LOCKED'
        const isUnlocked = revealStatus === 'UNLOCKED'
        const championCount = winners.filter((w) => isChampionAward(w.award)).length

        return (
          <div className="rounded-2xl border border-emerald-900/15 bg-gradient-to-r from-[#0C241B] via-[#102C25] to-[#143D2B] text-white p-5 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${
                      isUnlocked
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50'
                        : 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                    }`}
                  >
                    {isUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>Status Publikasi: {revealStatus}</span>
                  </span>

                  <select
                    value={period.id}
                    onChange={(e) => navigate(`/participant/periode/${e.target.value}`)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white focus:outline-none cursor-pointer"
                    aria-label="Pilih Periode OGSO"
                  >
                    {allPeriods.map((p) => (
                      <option key={p.id} value={p.id} className="text-slate-900">
                        {p.name} ({p.winner_reveal_status === 'UNLOCKED' ? 'UNLOCKED' : 'LOCKED'})
                      </option>
                    ))}
                  </select>
                </div>

                <h3 className="text-sm sm:text-base font-extrabold text-white">
                  {isUnlocked
                    ? `Pengumuman Pemenang ${period.name} Terbuka untuk Publik`
                    : `Pemenang ${period.name} Tersembunyi (Privat)`}
                </h3>
                <p className="text-xs text-emerald-100/75 max-w-2xl">
                  {isUnlocked
                    ? `Sebanyak ${championCount} data pemenang saat ini tampil di dashboard publik. Super Admin dapat mengunci kembali kapan saja.`
                    : `Nama pemenang (${championCount} entri) aman dan tidak dapat diakses publik. Menyimpan data pemenang tidak mempublikasikannya secara otomatis.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsPreviewWinnersOpen(true)}
                  leftIcon={<Eye className="w-3.5 h-3.5 mr-1" />}
                  className="bg-white/10 hover:bg-white/20 text-white border-white/25 text-xs font-semibold"
                >
                  Pratinjau Hasil
                </Button>

                {isSuperAdmin ? (
                  <>
                    {!isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPubReason('')
                          setPubConfirmAction('UNLOCK')
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#C6A45B] to-[#DCC78F] hover:brightness-105 text-[#0C241B] text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>UNLOCK ANNOUNCEMENT</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPubReason('')
                          setPubConfirmAction('LOCK')
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>LOCK ANNOUNCEMENT</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowAuditLogs((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-emerald-100 cursor-pointer"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>Audit Log ({auditLogs.length})</span>
                    </button>
                  </>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-[11px] text-emerald-100/85 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#DCC78F]" />
                    <span>Publikasi dikontrol oleh SUPER_ADMIN</span>
                  </div>
                )}
              </div>
            </div>

            {pubFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between ${
                  pubFeedback.type === 'success'
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-100'
                    : 'bg-rose-500/25 border border-rose-400/40 text-rose-100'
                }`}
              >
                <span>{pubFeedback.msg}</span>
                <button
                  type="button"
                  onClick={() => setPubFeedback(null)}
                  className="ml-2 opacity-80 hover:opacity-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Super Admin Audit Log Drawer */}
            {isSuperAdmin && showAuditLogs && (
              <div className="pt-3 border-t border-white/15 space-y-2">
                <div className="text-xs font-bold text-[#DCC78F] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  <span>Riwayat Audit Publikasi Pemenang ({period.name})</span>
                </div>
                {auditLogs.length === 0 ? (
                  <p className="text-[11px] text-emerald-100/60">
                    Belum ada riwayat perubahan status publikasi untuk periode ini.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                    {auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/25 border border-white/10 text-[11px]"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded font-black text-[10px] ${
                              log.action === 'UNLOCK'
                                ? 'bg-emerald-500/25 text-emerald-200'
                                : 'bg-rose-500/25 text-rose-200'
                            }`}
                          >
                            {log.action}
                          </span>
                          <span className="font-semibold text-white">{log.actor_username}</span>
                          <span className="text-emerald-200/70">
                            ({log.previous_status} &rarr; {log.new_status})
                          </span>
                          {log.reason && <span className="text-amber-200/80 italic">"{log.reason}"</span>}
                        </div>
                        <span className="text-emerald-200/60 font-mono">
                          {new Date(log.created_at).toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })()}

      {syncStatusMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-900 text-xs font-semibold flex items-center justify-between shadow-sm animate-fade-in">
          <span>{syncStatusMsg}</span>
          <button onClick={() => setSyncStatusMsg(null)} className="text-emerald-700 hover:text-emerald-900 ml-2">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Tabs Selection: 3 Sections */}
      <div className="flex border-b border-slate-200 gap-1 text-xs font-bold overflow-x-auto">
        <button
          onClick={() => setActiveTab('winners')}
          className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'winners'
              ? 'border-emerald-600 text-emerald-800 bg-emerald-50/40 rounded-t-lg'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4 text-amber-500" />
          <span>A. Data Juara ({winners.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('winner_certs')}
          className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'winner_certs'
              ? 'border-emerald-600 text-emerald-800 bg-emerald-50/40 rounded-t-lg'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Award className="w-4 h-4 text-amber-600" />
          <span>B. Sertifikat Pemenang ({filteredWinnerCerts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('participant_certs')}
          className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'participant_certs'
              ? 'border-emerald-600 text-emerald-800 bg-emerald-50/40 rounded-t-lg'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-emerald-600" />
          <span>C. Sertifikat Peserta ({filteredParticipantCerts.length})</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-xl bg-white border border-border shadow-subtle flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 w-full sm:max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Cari nama santri penerima atau nomor sertifikat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-border bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {/* Tombol "Kampusku" untuk admin kampus */}
          {assignedCampus && (
            <button
              type="button"
              onClick={() =>
                setCampusFilter((prev) =>
                  prev === assignedCampus ? 'all' : assignedCampus
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                campusFilter === assignedCampus
                  ? 'bg-emerald-700 text-white border-emerald-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-400 hover:text-emerald-700'
              }`}
              title={campusFilter === assignedCampus ? 'Klik untuk melihat semua kampus' : `Klik untuk hanya melihat juara dari ${assignedCampus}`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 21V7l9-4 9 4v14M3 21h18M9 21v-6h6v6" /></svg>
              {campusFilter === assignedCampus ? `✓ Kampusku` : 'Kampusku'}
            </button>
          )}

          {!assignedCampus && (
            <select
              value={campusFilter}
              onChange={(e) => setCampusFilter(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">Semua Kampus</option>
              {KAMPUS_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          )}

          {isLegacyPeriod ? (
            <select
              value={lombaFilter}
              onChange={(e) => setLombaFilter(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800"
            >
              <option value="all">Semua Bidang Lomba</option>
              {LEGACY_LOMBA_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={jenjangFilter}
              onChange={(e) => setJenjangFilter(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white"
            >
              <option value="all">Semua Jenjang</option>
              <option value="Jenjang 1">Jenjang 1 (Kelas 1)</option>
              <option value="Jenjang 2">Jenjang 2 (Kelas 2)</option>
              <option value="Jenjang 3">Jenjang 3 (Kelas 1 Int & 3)</option>
              <option value="Jenjang 4">Jenjang 4 (Kelas 3 Int & 4)</option>
              <option value="Jenjang 5">Jenjang 5 (Kelas 5)</option>
            </select>
          )}

          {/* Filter Dropdown Juara (Selalu Berurutan) */}
          <select
            value={awardFilter}
            onChange={(e) => setAwardFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white font-medium text-slate-800"
          >
            <option value="all">Semua Juara</option>
            {AWARD_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SECTION A: DATA JUARA                                    */}
      {/* ======================================================== */}
      {/* ======================================================== */}
      {/* SECTION A: DATA JUARA                                    */}
      {/* ======================================================== */}
      {activeTab === 'winners' && (
        <div className="space-y-4">
          {/* Floating / Sticky Bulk Actions Toolbar */}
          {selectedWinnerIds.length > 0 && (
            <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-3 p-3 px-4 rounded-xl bg-slate-900 text-white shadow-xl border border-slate-700 animate-in slide-in-from-top duration-200">
              <div className="flex items-center gap-2.5">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500 text-white font-bold text-xs">
                  {selectedWinnerIds.length}
                </span>
                <span className="font-semibold text-xs">Data Pemenang Dipilih</span>
                <button
                  type="button"
                  onClick={() => setSelectedWinnerIds([])}
                  className="text-[11px] text-slate-300 hover:text-white underline ml-2 cursor-pointer"
                >
                  Batal Pilih
                </button>
                <button
                  type="button"
                  onClick={handleToggleSelectAll}
                  className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold ml-2 cursor-pointer"
                >
                  {sortedWinners.length > 0 && sortedWinners.every((w) => selectedWinnerIds.includes(w.id))
                    ? 'Batal Pilih Semua'
                    : `Pilih Semua (${sortedWinners.length})`}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {isSuperAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleBulkDeleteWinners}
                    leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-400" />}
                    className="border-rose-500/50 bg-rose-950/40 text-rose-200 hover:bg-rose-900/60 hover:text-white text-xs"
                  >
                    Hapus ({selectedWinnerIds.length}) Terpilih
                  </Button>
                )}
              </div>
            </div>
          )}          <SectionCard
            title={`Daftar Pemenang ${period.name} (${sortedWinners.length} Santri)`}
            subtitle={
              isLegacyPeriod
                ? 'Daftar resmi santri pemenang kompetisi yang dipisahkan antar Bidang Lomba dan berurutan dari Juara 1 hingga Juara Harapan 2.'
                : 'Daftar resmi santri yang berhasil meraih juara pada babak final Olimpiade Gontor.'
            }
            action={
              sortedWinners.length > 0 ? (
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => setWinnerViewMode('by_lomba')}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                      winnerViewMode === 'by_lomba'
                        ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Pisahkan tabel per Bidang Lomba"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Per Bidang Lomba</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWinnerViewMode('flat')}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                      winnerViewMode === 'flat'
                        ? 'bg-white text-emerald-700 shadow-sm border border-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Semua dalam satu tabel gabungan"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Tabel Gabungan</span>
                  </button>
                </div>
              ) : undefined
            }
          >
            {/* Notice Banner: Selain Super Admin tidak bisa mengedit pemenang */}
            {!isSuperAdmin && (
              <div className="mb-4 flex flex-col sm:flex-row sm:items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  <strong>Mode Lihat Saja:</strong> Pengelolaan data pemenang hanya dapat dilakukan oleh <strong>Super Admin</strong>.
                  {assignedCampus && (
                    <> Anda sedang melihat <strong>seluruh juara</strong> dari semua kampus. Gunakan tombol{' '}
                    <button
                      type="button"
                      onClick={() => setCampusFilter((prev) => prev === assignedCampus ? 'all' : assignedCampus)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 font-bold hover:bg-amber-300 transition-colors cursor-pointer"
                    >
                      🏫 Kampusku
                    </button>
                    {' '}untuk melihat hanya juara dari {assignedCampus}.</>
                  )}
                </span>
              </div>
            )}

            {sortedWinners.length === 0 ? (
              <EmptyState
                title="Belum Ada Data Juara"
                description="Belum ada data santri pemenang untuk kriteria filter ini atau belum ada data yang diinput."
                action={
                  canAddWinner && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleOpenAddWinner}
                      leftIcon={<Plus className="w-4 h-4 mr-1" />}
                    >
                      Tambah Data Juara Sekarang
                    </Button>
                  )
                }
              />
            ) : winnerViewMode === 'by_lomba' ? (
              /* VIEW MODE 1: PISAHKAN DATA PEMENANG ANTAR LOMBA */
              <div className="space-y-5">
                {Object.entries(groupedWinners).map(([catName, catWinners]) => {
                  const safeList = Array.isArray(catWinners) ? catWinners.filter((item): item is PeriodWinner => Boolean(item && item.id)) : []
                  const isCatAllSelected =
                    safeList.length > 0 && safeList.every((w) => selectedWinnerIds.includes(w.id))

                  return (
                    <div
                      key={catName}
                      className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-subtle space-y-3.5"
                    >
                      {/* Lomba Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
                            <Trophy className="w-4 h-4" />
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-slate-900 text-sm">{catName}</h3>
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px] border border-slate-200">
                                {safeList.length} Pemenang
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Urutan: Juara 1 &rarr; Juara 2 &rarr; Juara 3 &rarr; Juara Harapan 1 &rarr; Juara Harapan 2
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleSelectCategory(safeList)}
                            className="text-[11px] font-semibold text-slate-600 hover:text-emerald-700 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 border border-slate-200 transition-colors cursor-pointer"
                          >
                            {isCatAllSelected ? 'Batal Pilih Lomba Ini' : 'Pilih Semua Lomba Ini'}
                          </button>
                        </div>
                      </div>

                      {/* Lomba Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70 font-semibold uppercase text-[10px] tracking-wider">
                              <th className="py-2.5 px-3 w-8">
                                <input
                                  type="checkbox"
                                  checked={isCatAllSelected}
                                  onChange={() => handleToggleSelectCategory(safeList)}
                                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                />
                              </th>
                              <th className="py-2.5 px-3 w-10">No</th>
                              <th className="py-2.5 px-3">Nama Santri</th>
                              <th className="py-2.5 px-3">Kampus</th>
                              {!isLegacyPeriod && <th className="py-2.5 px-3">Jenjang</th>}
                              <th className="py-2.5 px-3">Penghargaan / Juara</th>
                              <th className="py-2.5 px-3">Nilai</th>
                              {canAddWinner && <th className="py-2.5 px-3 text-right">Aksi</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {safeList.map((w, idx) => {
                              const isSelected = selectedWinnerIds.includes(w.id)
                              return (
                                <tr
                                  key={w.id}
                                  className={`transition-colors ${
                                    isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50/60'
                                  }`}
                                >
                                  <td className="py-2.5 px-3">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => handleToggleSelectWinner(w.id)}
                                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                                  <td className="py-2.5 px-3 font-bold text-slate-900">{w.student_name}</td>
                                  <td className="py-2.5 px-3 text-slate-600">{w.campus}</td>
                                  {!isLegacyPeriod && (
                                    <td className="py-2.5 px-3">
                                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[10px] border border-blue-200">
                                        {w.jenjang || '-'}
                                      </span>
                                    </td>
                                  )}
                                  <td className="py-2.5 px-3 font-bold">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] ${getAwardBadgeClass(
                                        w.award
                                      )}`}
                                    >
                                      <Trophy className="w-3 h-3 text-amber-600" />
                                      <span>{w.award}</span>
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 font-mono font-bold text-emerald-700">
                                    {w.score ?? '-'}
                                  </td>
                                  {canAddWinner && (
                                    <td className="py-2.5 px-3 text-right space-x-1">
                                      {canManageWinnerRecord(w) ? (
                                        <>
                                          <button
                                            onClick={() => handleOpenEditWinner(w)}
                                            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                                            title="Edit Data Juara"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            onClick={() => handleDeleteWinner(w.id, w.student_name, w)}
                                            className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                            title="Hapus"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </>
                                      ) : (
                                        <span className="text-[10px] text-slate-400 italic">Kampus lain</span>
                                      )}
                                    </td>
                                  )}
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              /* VIEW MODE 2: TABEL GABUNGAN */
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70 font-semibold uppercase text-[10px] tracking-wider">
                      <th className="py-3 px-3 w-8">
                        <input
                          type="checkbox"
                          checked={
                            sortedWinners.length > 0 &&
                            sortedWinners.every((w) => selectedWinnerIds.includes(w.id))
                          }
                          onChange={handleToggleSelectAll}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-3 w-10">No</th>
                      <th className="py-3 px-3">Nama Santri</th>
                      <th className="py-3 px-3">Kampus</th>
                      {!isLegacyPeriod && <th className="py-3 px-3">Jenjang</th>}
                      <th className="py-3 px-3">Penghargaan / Juara</th>
                      <th className="py-3 px-3">Bidang Lomba</th>
                      <th className="py-3 px-3">Nilai</th>
                      {canAddWinner && <th className="py-3 px-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedWinners
                      .filter((item): item is PeriodWinner => Boolean(item && item.id))
                      .map((w, idx) => {
                      const isSelected = selectedWinnerIds.includes(w.id)
                      return (
                        <tr
                          key={w.id}
                          className={`transition-colors ${
                            isSelected ? 'bg-emerald-50/50' : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <td className="py-3 px-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectWinner(w.id)}
                              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3 font-mono text-slate-400">{idx + 1}</td>
                          <td className="py-3 px-3 font-bold text-slate-900">{w.student_name}</td>
                          <td className="py-3 px-3 text-slate-600">{w.campus}</td>
                          {!isLegacyPeriod && (
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-[10px] border border-blue-200">
                                {w.jenjang || '-'}
                              </span>
                            </td>
                          )}
                          <td className="py-3 px-3 font-bold">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] ${getAwardBadgeClass(
                                w.award
                              )}`}
                            >
                              <Trophy className="w-3 h-3 text-amber-600" />
                              <span>{w.award}</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-700 font-medium">
                            <span
                              className={
                                isLegacyPeriod
                                  ? 'px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-semibold text-[11px] border border-emerald-200 inline-block'
                                  : ''
                              }
                            >
                              {w.category}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-emerald-700">{w.score ?? '-'}</td>
                          {canAddWinner && (
                            <td className="py-3 px-3 text-right space-x-1">
                              {canManageWinnerRecord(w) ? (
                                <>
                                  <button
                                    onClick={() => handleOpenEditWinner(w)}
                                    className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                                    title="Edit Data Juara"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteWinner(w.id, w.student_name, w)}
                                    className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                    title="Hapus"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">Kampus lain</span>
                              )}
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION B: UNDUH & UNGGAH SERTIFIKAT PEMENANG            */}
      {/* ======================================================== */}
      {activeTab === 'winner_certs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
            <div className="text-xs text-amber-950 space-y-0.5">
              <p className="font-bold">
                {isSuperAdmin
                  ? 'Kelola & Unggah PDF Sertifikat Pemenang (Semua Kampus)'
                  : `Sertifikat Pemenang Kontingen ${assignedCampus}`}
              </p>
              <p className="text-[11px] text-amber-800">
                {isSuperAdmin
                  ? 'Unggah berkas PDF sertifikat pemenang per santri atau kolektif per kampus agar dapat diunduh oleh masing-masing Admin Kampus.'
                  : `Anda dapat mengunduh berkas PDF sertifikat pemenang resmi khusus kontingen ${assignedCampus}.`}
              </p>
            </div>
            {isSuperAdmin && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleOpenUploadCertModal('winner')}
                leftIcon={<Upload className="w-4 h-4 mr-1" />}
                className="bg-amber-700 hover:bg-amber-800 text-white"
              >
                Unggah PDF Sertifikat Pemenang
              </Button>
            )}
          </div>

          {sortedWinnerCerts.length === 0 ? (
            <EmptyState
              title="Belum Ada Sertifikat Pemenang"
              description={
                isSuperAdmin
                  ? 'Belum ada sertifikat juara yang diunggah untuk periode ini. Klik "Unggah PDF Sertifikat Pemenang" untuk menambahkan.'
                  : `Belum ada sertifikat pemenang yang diunggah untuk kontingen ${assignedCampus}.`
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedWinnerCerts.map((cert) => {
                const hasPdf = Boolean(cert.pdf_storage_path || cert.pdf_url)
                return (
                  <div
                    key={cert.id}
                    className="p-5 rounded-2xl bg-white border border-amber-200/80 hover:border-amber-400 shadow-subtle hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                          <Award className="w-3 h-3 text-amber-700" />
                          <span>Sertifikat Pemenang</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            hasPdf
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          <FileText className="w-3 h-3" />
                          {hasPdf ? 'PDF Siap' : 'Belum Upload'}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{cert.recipient_name}</h4>
                        <p className="text-xs text-amber-800 font-semibold mt-0.5">{cert.award_title}</p>
                      </div>

                      <div className="text-[11px] text-slate-500 space-y-0.5 pt-1">
                        <p>
                          Kampus: <strong>{cert.campus}</strong>
                        </p>
                        {!isLegacyPeriod && cert.jenjang && (
                          <p>
                            Jenjang: <strong>{cert.jenjang}</strong>
                          </p>
                        )}
                        {cert.pdf_file_name && (
                          <p className="text-[10px] text-emerald-700 font-medium truncate">
                            Berkas: {cert.pdf_file_name} {cert.pdf_file_size ? `(${formatFileSize(cert.pdf_file_size)})` : ''}
                          </p>
                        )}
                        <p className="font-mono text-[10px] text-slate-400">{cert.certificate_number}</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewCert(cert)}
                          leftIcon={<Eye className="w-3.5 h-3.5 mr-1" />}
                        >
                          Pratinjau
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={!hasPdf}
                          onClick={() => handleDownloadPdf(cert)}
                          leftIcon={<Download className="w-3.5 h-3.5 mr-1" />}
                          className="bg-amber-700 hover:bg-amber-800 text-white disabled:opacity-50"
                        >
                          Unduh PDF
                        </Button>
                      </div>
                      {isSuperAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCert(cert)}
                          leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500 mr-1" />}
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2"
                          title="Hapus Sertifikat"
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SECTION C: UNDUH & UNGGAH SERTIFIKAT PESERTA             */}
      {/* ======================================================== */}
      {activeTab === 'participant_certs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
            <div className="text-xs text-emerald-950 space-y-0.5">
              <p className="font-bold">
                {isSuperAdmin
                  ? 'Kelola & Unggah PDF Sertifikat Peserta (Semua Kampus)'
                  : `Sertifikat Peserta Kontingen ${assignedCampus}`}
              </p>
              <p className="text-[11px] text-emerald-800">
                {isSuperAdmin
                  ? 'Unggah berkas PDF sertifikat kepesertaan per santri atau kolektif per kampus agar dapat diunduh oleh masing-masing Admin Kampus.'
                  : `Anda dapat mengunduh berkas PDF sertifikat peserta resmi khusus kontingen ${assignedCampus}.`}
              </p>
            </div>
            {isSuperAdmin && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleOpenUploadCertModal('participant')}
                leftIcon={<Upload className="w-4 h-4 mr-1" />}
              >
                Unggah PDF Sertifikat Peserta
              </Button>
            )}
          </div>

          {filteredParticipantCerts.length === 0 ? (
            <EmptyState
              title="Belum Ada Sertifikat Peserta"
              description={
                isSuperAdmin
                  ? 'Belum ada sertifikat kepesertaan yang diunggah untuk periode ini. Klik "Unggah PDF Sertifikat Peserta" untuk menambahkan.'
                  : `Belum ada sertifikat peserta yang diunggah untuk kontingen ${assignedCampus}.`
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredParticipantCerts.map((cert) => {
                const hasPdf = Boolean(cert.pdf_storage_path || cert.pdf_url)
                return (
                  <div
                    key={cert.id}
                    className="p-5 rounded-2xl bg-white border border-emerald-200/80 hover:border-emerald-400 shadow-subtle hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
                          <Sparkles className="w-3 h-3 text-emerald-700" />
                          <span>Sertifikat Kepesertaan</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            hasPdf
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          <FileText className="w-3 h-3" />
                          {hasPdf ? 'PDF Siap' : 'Belum Upload'}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-sm text-slate-900">{cert.recipient_name}</h4>
                        <p className="text-xs text-slate-600 mt-0.5">{cert.award_title}</p>
                      </div>

                      <div className="text-[11px] text-slate-500 space-y-0.5 pt-1">
                        <p>
                          Kampus: <strong>{cert.campus}</strong>
                        </p>
                        {!isLegacyPeriod && cert.jenjang && (
                          <p>
                            Jenjang: <strong>{cert.jenjang}</strong>
                          </p>
                        )}
                        {cert.pdf_file_name && (
                          <p className="text-[10px] text-emerald-700 font-medium truncate">
                            Berkas: {cert.pdf_file_name} {cert.pdf_file_size ? `(${formatFileSize(cert.pdf_file_size)})` : ''}
                          </p>
                        )}
                        <p className="font-mono text-[10px] text-slate-400">{cert.certificate_number}</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPreviewCert(cert)}
                          leftIcon={<Eye className="w-3.5 h-3.5 mr-1" />}
                        >
                          Pratinjau
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={!hasPdf}
                          onClick={() => handleDownloadPdf(cert)}
                          leftIcon={<Download className="w-3.5 h-3.5 mr-1" />}
                          className="disabled:opacity-50"
                        >
                          Unduh PDF
                        </Button>
                      </div>
                      {isSuperAdmin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteCert(cert)}
                          leftIcon={<Trash2 className="w-3.5 h-3.5 text-rose-500 mr-1" />}
                          className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2"
                          title="Hapus Sertifikat"
                        >
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL PREVIEW SERTIFIKAT */}
      {previewCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Pratinjau Sertifikat Resmi — {previewCert.certificate_number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Certificate Template Graphic Card */}
            <div className="p-8 bg-gradient-to-br from-amber-50/40 via-white to-emerald-50/30 text-center space-y-4">
              <div className="border-4 border-double border-amber-600/40 p-6 rounded-2xl bg-white shadow-sm space-y-3">
                <div className="space-y-1">
                  <p className="text-[10px] tracking-widest uppercase font-bold text-amber-800">
                    Pondok Modern Darussalam Gontor
                  </p>
                  <h2 className="text-xl font-serif font-bold text-slate-900 tracking-wide">
                    SERTIFIKAT PENGHARGAAN
                  </h2>
                  <p className="text-[11px] text-slate-500 font-serif">
                    Nomor: <span className="font-mono">{previewCert.certificate_number}</span>
                  </p>
                </div>

                <div className="py-2">
                  <p className="text-xs text-slate-500">Diberikan secara resmi kepada:</p>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight text-emerald-900 underline decoration-amber-400 underline-offset-4">
                    {previewCert.recipient_name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Kontingen: <strong>{previewCert.campus}</strong>
                    {!isLegacyPeriod && previewCert.jenjang ? ` (${previewCert.jenjang})` : ''}
                  </p>
                </div>

                <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/60 max-w-md mx-auto">
                  <p className="text-xs font-bold text-amber-950">{previewCert.award_title}</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Pada perhelatan Olimpiade Gontor Sains & Matematika ({period.name})
                  </p>
                </div>

                <div className="pt-4 flex items-center justify-between text-[10px] text-slate-500 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-left">
                    <QrCode className="w-8 h-8 text-slate-700" />
                    <div>
                      <p className="font-bold text-slate-800">QR Validasi</p>
                      <p className="font-mono text-[9px]">{previewCert.verification_code}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p>Ponorogo, {new Date(previewCert.issue_date).toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
                    <p className="font-bold text-slate-800">Panitia Pusat OGSO</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <Link
                to={`/verify/${previewCert.verification_code}`}
                target="_blank"
                className="text-xs text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1"
              >
                <span>Halaman Verifikasi Publik</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleDownloadPdf(previewCert)}
                leftIcon={<Download className="w-3.5 h-3.5 mr-1" />}
              >
                Unduh PDF Resmi
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ADD / EDIT WINNER (Authorized Admins: Super Admin all campuses, Campus Admin own campus) */}
      {isAddWinnerModalOpen && canAddWinner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-slate-50 shrink-0">
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {editingWinner ? 'Edit Data Juara' : 'Tambah Data Pemenang'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddWinnerModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveWinner} className="p-5 space-y-3.5 text-xs overflow-y-auto">
              {winnerFormError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {winnerFormError}
                </div>
              )}

              {/* Private Save Notice */}
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  Data pemenang disimpan secara <strong>privat</strong> dan tidak dipublikasikan otomatis sebelum Super Admin menekan <strong>UNLOCK ANNOUNCEMENT</strong>.
                </span>
              </div>

              {/* Select Period */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Periode OGSO</label>
                <select
                  value={winnerPeriodId || period.id}
                  onChange={(e) => setWinnerPeriodId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold text-slate-800"
                >
                  {allPeriods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.winner_reveal_status === 'UNLOCKED' ? 'UNLOCKED' : 'LOCKED'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Select from Existing Registered Participants */}
              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="font-semibold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Pilih dari Data Peserta Terdaftar (Opsional)</span>
                  </span>
                  {selectedStudentId && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      Terpilih
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={participantSearch}
                  onChange={(e) => setParticipantSearch(e.target.value)}
                  placeholder="Ketik nama santri atau username untuk mencari peserta..."
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                />
                {registeredParticipants.length > 0 && (
                  <div className="max-h-28 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                    {registeredParticipants.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleSelectParticipant(st)}
                        className={`w-full text-left px-2.5 py-1.5 text-[11px] flex items-center justify-between hover:bg-emerald-50 transition-colors cursor-pointer ${
                          selectedStudentId === st.id ? 'bg-emerald-50 font-bold text-emerald-900' : 'text-slate-700'
                        }`}
                      >
                        <span className="truncate">{st.full_name}</span>
                        <span className="text-[10px] text-slate-500 shrink-0 ml-2">
                          {st.kampus} {st.jenjang ? `• ${st.jenjang}` : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Nama Lengkap Santri</label>
                <input
                  type="text"
                  required
                  value={winnerName}
                  onChange={(e) => setWinnerName(e.target.value)}
                  placeholder="Contoh: Nainawa Annabila"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className={isLegacyPeriod ? 'space-y-1' : 'grid grid-cols-2 gap-3'}>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Kampus Kontingen</label>
                  <select
                    value={isSuperAdmin ? winnerCampus : (assignedCampus || winnerCampus)}
                    disabled={!isSuperAdmin}
                    onChange={(e) => setWinnerCampus(e.target.value as StudentKampus)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100 disabled:text-slate-600"
                  >
                    {KAMPUS_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                {!isLegacyPeriod && (
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Jenjang</label>
                    <select
                      value={winnerJenjang}
                      onChange={(e) => setWinnerJenjang(e.target.value as any)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      <option value="Jenjang 1">Jenjang 1 (Kelas 1)</option>
                      <option value="Jenjang 2">Jenjang 2 (Kelas 2)</option>
                      <option value="Jenjang 3">Jenjang 3 (Kelas 1 Int & Kelas 3)</option>
                      <option value="Jenjang 4">Jenjang 4 (Kelas 3 Int & Kelas 4)</option>
                      <option value="Jenjang 5">Jenjang 5 (Kelas 5)</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700 flex items-center justify-between">
                    <span>Penghargaan / Juara</span>
                    <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                      Dropdown
                    </span>
                  </label>
                  <select
                    value={winnerAward}
                    onChange={(e) => setWinnerAward(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-medium text-slate-800"
                  >
                    {AWARD_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    {!AWARD_OPTIONS.includes(winnerAward as any) && winnerAward && (
                      <option value={winnerAward}>{winnerAward}</option>
                    )}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Nilai Akhir (Opsional)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={winnerScore}
                    onChange={(e) => setWinnerScore(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="98.5"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 flex items-center justify-between">
                  <span>Bidang Lomba</span>
                  {isLegacyPeriod && (
                    <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Pilihan Dropdown Resmi
                    </span>
                  )}
                </label>
                {isLegacyPeriod ? (
                  <select
                    value={winnerCategory}
                    onChange={(e) => setWinnerCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-medium text-slate-800"
                  >
                    {LEGACY_LOMBA_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    {!LEGACY_LOMBA_OPTIONS.includes(winnerCategory as any) && winnerCategory && (
                      <option value={winnerCategory}>{winnerCategory}</option>
                    )}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={winnerCategory}
                    onChange={(e) => setWinnerCategory(e.target.value)}
                    placeholder="Matematika Terpadu"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddWinnerModalOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {editingWinner ? 'Simpan Perubahan' : 'Tambah Pemenang'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL PREVIEW UNPUBLISHED / PUBLISHED WINNERS */}
      {isPreviewWinnersOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#0C241B] rounded-3xl max-w-5xl w-full border border-emerald-500/30 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-emerald-500/20 bg-[#081913] text-white shrink-0">
              <div className="flex items-center gap-2.5">
                <Eye className="w-5 h-5 text-[#DCC78F]" />
                <div>
                  <h3 className="text-sm font-bold">
                    Pratinjau Pengumuman Pemenang — {period.name}
                  </h3>
                  <p className="text-[11px] text-emerald-200/70">
                    Simulasi tampilan halaman publik setelah pengumuman dibuka (UNLOCKED)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPreviewWinnersOpen(false)}
                className="p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              <WinnerRevealBoard
                periodName={period.name}
                periodYear={period.year}
                revealStatus={period.winner_reveal_status === 'UNLOCKED' ? 'UNLOCKED' : 'LOCKED'}
                winners={winners.filter((w) => isChampionAward(w.award))}
                isPreview={true}
                variant="dark"
              />
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG FOR SUPER_ADMIN LOCK / UNLOCK */}
      {pubConfirmAction && isSuperAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div
              className={`px-5 py-4 border-b flex items-center gap-2.5 ${
                pubConfirmAction === 'UNLOCK'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              {pubConfirmAction === 'UNLOCK' ? (
                <Unlock className="w-5 h-5 text-emerald-700" />
              ) : (
                <Lock className="w-5 h-5 text-rose-700" />
              )}
              <h3 className="text-sm font-extrabold">
                {pubConfirmAction === 'UNLOCK'
                  ? 'Konfirmasi Buka Pengumuman (UNLOCK)'
                  : 'Konfirmasi Kunci Pengumuman (LOCK)'}
              </h3>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              <p className="leading-relaxed">
                {pubConfirmAction === 'UNLOCK' ? (
                  <>
                    Anda akan membuka pengumuman pemenang untuk periode <strong>{period.name}</strong> ({winners.filter((w) => isChampionAward(w.award)).length} pemenang). Semua nama pemenang akan langsung terlihat di dashboard publik.
                  </>
                ) : (
                  <>
                    Anda akan mengunci kembali pengumuman pemenang untuk periode <strong>{period.name}</strong>. Publik akan kembali melihat placeholder <em>"Pengumuman Pemenang Segera Hadir"</em>.
                  </>
                )}
              </p>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Catatan Audit (Opsional)</label>
                <input
                  type="text"
                  value={pubReason}
                  onChange={(e) => setPubReason(e.target.value)}
                  placeholder={
                    pubConfirmAction === 'UNLOCK'
                      ? 'Contoh: Awarding Ceremony OGSO 2026 selesai'
                      : 'Contoh: Revisi data pemenang oleh Dewan Juri'
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isTogglingPub}
                  onClick={() => setPubConfirmAction(null)}
                >
                  Batal
                </Button>
                <button
                  type="button"
                  disabled={isTogglingPub}
                  onClick={handleConfirmPublicationToggle}
                  className={`px-4 py-2 rounded-lg text-xs font-bold text-white shadow-sm cursor-pointer disabled:opacity-60 ${
                    pubConfirmAction === 'UNLOCK'
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {isTogglingPub
                    ? 'Memproses...'
                    : pubConfirmAction === 'UNLOCK'
                    ? 'Ya, UNLOCK Sekarang'
                    : 'Ya, LOCK Sekarang'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL UNGGAH PDF SERTIFIKAT (Super Admin Only) */}
      {isUploadCertModalOpen && isSuperAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-slate-50 shrink-0">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Unggah PDF {uploadCertType === 'winner' ? 'Sertifikat Pemenang' : 'Sertifikat Peserta'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadCertModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadCertSubmit} className="p-5 space-y-3.5 text-xs overflow-y-auto">
              {uploadCertError && (
                <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {uploadCertError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Jenis Sertifikat</label>
                  <select
                    value={uploadCertType}
                    onChange={(e) => setUploadCertType(e.target.value as 'winner' | 'participant')}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                  >
                    <option value="winner">Sertifikat Pemenang</option>
                    <option value="participant">Sertifikat Peserta</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Kampus Tujuan</label>
                  <select
                    value={uploadCertCampus}
                    onChange={(e) => setUploadCertCampus(e.target.value as StudentKampus)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
                  >
                    {KAMPUS_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Participant Picker for selected campus */}
              <div className="space-y-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Pilih Santri {uploadCertCampus} (Opsional — atau isi manual untuk kolektif)</span>
                </label>
                <input
                  type="text"
                  value={uploadParticipantQuery}
                  onChange={(e) => setUploadParticipantQuery(e.target.value)}
                  placeholder={`Cari santri di ${uploadCertCampus}...`}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                />
                {uploadCampusParticipants.length > 0 && (
                  <div className="max-h-24 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                    {uploadCampusParticipants.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setUploadCertRecipient(st.full_name)
                          setUploadCertNisn(st.username || '')
                          if (!isLegacyPeriod && st.jenjang) setUploadCertJenjang(st.jenjang)
                        }}
                        className="w-full text-left px-2.5 py-1.5 text-[11px] flex items-center justify-between hover:bg-emerald-50 cursor-pointer"
                      >
                        <span className="font-medium text-slate-800 truncate">{st.full_name}</span>
                        <span className="text-[10px] text-slate-500 ml-2 shrink-0">{st.jenjang || st.kampus}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Nama Penerima / Label Berkas</label>
                <input
                  type="text"
                  required
                  value={uploadCertRecipient}
                  onChange={(e) => setUploadCertRecipient(e.target.value)}
                  placeholder={`Contoh: Ahmad Fauzan atau Kolektif Peserta ${uploadCertCampus}`}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className={isLegacyPeriod ? 'space-y-1' : 'grid grid-cols-2 gap-3'}>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Keterangan / Penghargaan</label>
                  <input
                    type="text"
                    value={uploadCertAwardTitle}
                    onChange={(e) => setUploadCertAwardTitle(e.target.value)}
                    placeholder={
                      uploadCertType === 'winner'
                        ? 'Contoh: Juara 1 Matematika Terpadu'
                        : 'Contoh: Peserta Resmi OGSO 2026'
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                {!isLegacyPeriod && (
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Jenjang (Opsional)</label>
                    <select
                      value={uploadCertJenjang}
                      onChange={(e) => setUploadCertJenjang(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      <option value="">Semua Jenjang / Kolektif</option>
                      <option value="Jenjang 1">Jenjang 1</option>
                      <option value="Jenjang 2">Jenjang 2</option>
                      <option value="Jenjang 3">Jenjang 3</option>
                      <option value="Jenjang 4">Jenjang 4</option>
                      <option value="Jenjang 5">Jenjang 5</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700">Berkas PDF Sertifikat (Maks. 15 MB)</label>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={(e) => setUploadCertFile(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 border border-dashed border-emerald-400 rounded-xl bg-emerald-50/40 text-xs cursor-pointer"
                />
                {uploadCertFile && (
                  <p className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>
                      {uploadCertFile.name} ({formatFileSize(uploadCertFile.size)})
                    </span>
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isUploadingCert}
                  onClick={() => setIsUploadCertModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isUploadingCert}
                  leftIcon={<Upload className="w-3.5 h-3.5 mr-1" />}
                >
                  {isUploadingCert ? 'Mengunggah...' : 'Unggah & Simpan PDF'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Import Excel Juara */}
      {period && (
        <WinnerImportModal
          isOpen={isImportWinnerModalOpen}
          onClose={() => setIsImportWinnerModalOpen(false)}
          period={period}
          existingWinners={winners}
          onSuccess={() => {
            loadPeriodData()
          }}
        />
      )}
    </div>
  )
}
