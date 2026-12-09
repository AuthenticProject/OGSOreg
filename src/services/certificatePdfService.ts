import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { cloudCircuitBreaker } from './supabase/cloudCircuitBreaker'
import { participantPeriodService, type PeriodCertificate } from './participantPeriodService'
import type { AppUserProfile } from '../types/auth'

const MAX_PDF_SIZE_BYTES = 15 * 1024 * 1024 // 15 MB
const STORAGE_BUCKET = 'certificates'

export interface UploadCertificatePdfInput {
  file: File
  periodId: string
  certificateType: 'winner' | 'participant'
  campus: string
  recipientName: string
  nisnUsername?: string
  jenjang?: string
  awardTitle?: string
  actorProfile: AppUserProfile | null
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Gagal membaca berkas PDF.'))
    reader.readAsDataURL(file)
  })
}

function triggerBrowserDownload(url: string, filename: string): void {
  if (typeof document === 'undefined') return
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

class CertificatePdfService {
  /**
   * Super Admin-only: Uploads a PDF certificate (winner or participant) for a specific campus & period.
   */
  public async uploadCertificatePdf(
    input: UploadCertificatePdfInput
  ): Promise<{ success: boolean; certificate?: PeriodCertificate; error?: string }> {
    const {
      file,
      periodId,
      certificateType,
      campus,
      recipientName,
      nisnUsername,
      jenjang,
      awardTitle,
      actorProfile,
    } = input

    // 1. Strict role check: Only Super Admin may upload certificates
    if (!actorProfile || actorProfile.role !== 'super_admin') {
      return {
        success: false,
        error: 'AKSES DITOLAK: Hanya Super Admin yang berwenang mengunggah PDF sertifikat.',
      }
    }

    // 2. Validate file type & size
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) {
      return {
        success: false,
        error: 'Format berkas tidak valid. Harap unggah file berformat PDF (.pdf).',
      }
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
      return {
        success: false,
        error: 'Ukuran file terlalu besar. Maksimal ukuran PDF adalah 15 MB.',
      }
    }

    if (!recipientName.trim() || !campus.trim()) {
      return {
        success: false,
        error: 'Nama penerima/label sertifikat dan kampus tujuan wajib diisi.',
      }
    }

    const now = new Date().toISOString()
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const storagePath = `${periodId}/${certificateType}/${campus}/${Date.now()}_${cleanFileName}`

    let pdfStoragePath: string | undefined
    let pdfUrl: string | undefined

    // 3. Upload to Supabase Storage when configured & authenticated
    let uploadedToCloudStorage = false
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        if (sessionData?.session?.user) {
          const { error: uploadError } = await supabase.storage
            .from(STORAGE_BUCKET)
            .upload(storagePath, file, {
              contentType: 'application/pdf',
              upsert: false,
            })

          if (!uploadError) {
            pdfStoragePath = storagePath
            uploadedToCloudStorage = true
          } else {
            console.warn('[CertificatePdfService] Storage upload warning:', uploadError.message)
          }
        }
      } catch (err) {
        console.warn('[CertificatePdfService] Storage upload exception:', err)
      }
    }

    // 4. Local/offline fallback (Data URL for files <= 2.5MB when cloud storage isn't available)
    if (!uploadedToCloudStorage) {
      if (file.size <= 2.5 * 1024 * 1024) {
        try {
          pdfUrl = await readFileAsDataUrl(file)
        } catch {
          return { success: false, error: 'Gagal memproses berkas PDF.' }
        }
      } else {
        return {
          success: false,
          error:
            'Supabase Storage belum aktif/terautentikasi untuk file > 2.5 MB. Silakan jalankan migrasi Storage atau unggah file <= 2.5 MB.',
        }
      }
    }

    // 5. Generate certificate metadata & save
    const periodYear = periodId.match(/\b(20\d\d)\b/)?.[1] || new Date().getFullYear()
    const typeCode = certificateType === 'winner' ? 'WIN' : 'PART'
    const randomCode = Math.random().toString(36).substring(2, 7).toUpperCase()
    const certNumber = `CERT/OGSO-${periodYear}/${typeCode}/${randomCode}`
    const verificationCode = `OGSO-${periodYear}-${randomCode}-${Date.now().toString(36).toUpperCase()}`

    const savedCert = participantPeriodService.saveCertificate({
      period_id: periodId,
      certificate_number: certNumber,
      certificate_type: certificateType,
      recipient_name: recipientName.trim(),
      nisn_username: (nisnUsername || recipientName).trim().toLowerCase().replace(/\s+/g, '_'),
      campus: campus.trim(),
      jenjang: jenjang?.trim() || undefined,
      award_title:
        awardTitle?.trim() ||
        (certificateType === 'winner' ? 'Sertifikat Pemenang OGSO' : 'Sertifikat Peserta OGSO'),
      issue_date: now,
      is_published: true,
      is_revoked: false,
      verification_code: verificationCode,
      pdf_url: pdfUrl,
      pdf_storage_path: pdfStoragePath,
      pdf_file_name: file.name,
      pdf_file_size: file.size,
      uploaded_by: actorProfile.username,
      uploaded_at: now,
    })

    // Sync row to competition_certificates table if Supabase is configured
    if (isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const { data: sessionData } = await supabase.auth.getSession()
        if (sessionData?.session?.user) {
          await supabase.from('competition_certificates').upsert({
            id: savedCert.id,
            certificate_number: savedCert.certificate_number,
            period_id: savedCert.period_id,
            student_name: savedCert.recipient_name,
            campus: savedCert.campus,
            category: savedCert.jenjang || 'Umum',
            type: savedCert.certificate_type,
            award: savedCert.award_title || null,
            issued_date: savedCert.issue_date,
            jenjang: savedCert.jenjang || null,
            verification_code: savedCert.verification_code,
            is_published: true,
            is_revoked: false,
            pdf_url: savedCert.pdf_url || null,
            pdf_storage_path: savedCert.pdf_storage_path || null,
            pdf_file_name: savedCert.pdf_file_name || null,
            pdf_file_size: savedCert.pdf_file_size || null,
            uploaded_by: savedCert.uploaded_by || null,
            uploaded_at: savedCert.uploaded_at || null,
          })
        }
      } catch {
        // Non-blocking
      }
    }

    return {
      success: true,
      certificate: savedCert,
    }
  }

  /**
   * Downloads a certificate PDF.
   * Enforces strict campus isolation: Campus Admin can ONLY download certificates for their own campus.
   */
  public async downloadCertificatePdf(
    cert: PeriodCertificate,
    actorProfile: AppUserProfile | null
  ): Promise<{ success: boolean; error?: string }> {
    if (!actorProfile) {
      return { success: false, error: 'Anda harus masuk untuk mengunduh sertifikat.' }
    }

    if (
      actorProfile.role !== 'super_admin' &&
      actorProfile.campus_id &&
      cert.campus !== actorProfile.campus_id
    ) {
      return {
        success: false,
        error: `AKSES DITOLAK: Admin Kampus ${actorProfile.campus_id} tidak berwenang mengunduh sertifikat milik ${cert.campus}.`,
      }
    }

    const downloadFilename =
      cert.pdf_file_name ||
      `Sertifikat_${cert.certificate_type.toUpperCase()}_${cert.recipient_name.replace(/\s+/g, '_')}.pdf`

    // 1. Prefer Supabase Storage signed URL when pdf_storage_path is present
    if (cert.pdf_storage_path && isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .createSignedUrl(cert.pdf_storage_path, 120, { download: downloadFilename })

        if (!error && data?.signedUrl) {
          triggerBrowserDownload(data.signedUrl, downloadFilename)
          return { success: true }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Gagal membuat tautan unduhan PDF.'
        return { success: false, error: msg }
      }
    }

    // 2. Fallback to stored pdf_url (Data URL / direct URL)
    if (cert.pdf_url) {
      triggerBrowserDownload(cert.pdf_url, downloadFilename)
      return { success: true }
    }

    return {
      success: false,
      error: 'Berkas PDF untuk sertifikat ini belum diunggah oleh Super Admin.',
    }
  }

  /**
   * Super Admin-only: Deletes certificate PDF from Storage and removes certificate record.
   */
  public async deleteCertificatePdf(
    cert: PeriodCertificate,
    actorProfile: AppUserProfile | null
  ): Promise<{ success: boolean; error?: string }> {
    if (!actorProfile || actorProfile.role !== 'super_admin') {
      return {
        success: false,
        error: 'AKSES DITOLAK: Hanya Super Admin yang berwenang menghapus sertifikat.',
      }
    }

    if (cert.pdf_storage_path && isSupabaseConfigured() && cloudCircuitBreaker.canExecuteQuery()) {
      try {
        await supabase.storage.from(STORAGE_BUCKET).remove([cert.pdf_storage_path])
        await supabase.from('competition_certificates').delete().eq('id', cert.id)
      } catch {
        // Non-blocking
      }
    }

    participantPeriodService.deleteCertificate(cert.id)
    return { success: true }
  }
}

export const certificatePdfService = new CertificatePdfService()
