import React from 'react'
import { FileText, Download, ExternalLink, Award, ShieldCheck } from 'lucide-react'

const SK_PEMENANG_PDF_URL = '/documents/SURAT-KEPUTUSAN-PEMENANG-OGSO-2026.pdf'

export interface OfficialWinnerDecreeSectionProps {
  showHeader?: boolean
}

export const OfficialWinnerDecreeSection: React.FC<OfficialWinnerDecreeSectionProps> = ({
  showHeader = true,
}) => {
  return (
    <section
      id="sk-pemenang-2026"
      className="py-16 sm:py-24 bg-[#F5F8F4] text-[#0C241B] border-b border-emerald-900/10"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {showHeader && (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 border border-emerald-300 text-xs font-bold text-[#166534] uppercase tracking-wider">
                <Award className="w-3.5 h-3.5 text-amber-600" />
                <span>Dokumen Resmi • OGSO 2026</span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0C241B]">
                Surat Keputusan Pemenang OGSO 2026
              </h2>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Dokumen resmi penetapan pemenang Online Gontor Science Olympiad (OGSO) Tahun 2026 oleh Panitia Pusat &amp; Dewan Juri. Anda dapat membaca langsung atau mengunduh salinan PDF resmi di bawah ini.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={SK_PEMENANG_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-[#166534] border border-emerald-300 text-xs font-bold shadow-xs transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka di Tab Baru</span>
              </a>

              <a
                href={SK_PEMENANG_PDF_URL}
                download="SURAT KEPUTUSAN PEMENANG OGSO 2026.pdf"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532D] text-white text-xs font-bold shadow-sm transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Unduh SK Pemenang (PDF)</span>
              </a>
            </div>
          </div>
        )}

        {/* PDF Preview Container */}
        <div className="rounded-3xl bg-white border border-emerald-900/15 shadow-lg overflow-hidden">
          <div className="px-5 py-3.5 bg-gradient-to-r from-[#0C241B] via-[#102C25] to-[#14532D] text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs font-bold">
              <FileText className="w-4 h-4 text-[#DCC78F]" />
              <span>SURAT KEPUTUSAN PEMENANG OGSO 2026.pdf</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-200/90 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" />
              <span>Dokumen Resmi Terverifikasi</span>
            </div>
          </div>

          <div className="w-full h-[640px] sm:h-[780px] bg-slate-100">
            <iframe
              src={`${SK_PEMENANG_PDF_URL}#view=FitH`}
              title="Surat Keputusan Pemenang OGSO 2026"
              className="w-full h-full border-0"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
