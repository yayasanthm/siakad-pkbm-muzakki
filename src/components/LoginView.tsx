import React from 'react';
import { AlertCircle, BookOpen, FileCheck2, ShieldCheck } from 'lucide-react';
import { useAcademic } from '../context/AcademicContext';

export const LoginView: React.FC = () => {
  const { dataset, loginWithGoogle, enterPreviewMode, isLoading, authError, clearAuthError } =
    useAcademic();
  const { institution } = dataset;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {/* Left Institutional Identity Column */}
        <div className="lg:col-span-7 bg-[#114B32] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 bg-white rounded-xl p-2 flex items-center justify-center shrink-0 border border-white/20">
                <img
                  src={institution.logoPath}
                  alt={`Logo Resmi ${institution.displayName}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-medium tracking-wider text-[#F4D37E] uppercase">
                  Pusat Kegiatan Belajar Masyarakat
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-white mt-0.5">
                  {institution.displayName}
                </h1>
              </div>
            </div>

            <div className="border-t border-white/15 pt-6 space-y-3">
              <h2 className="text-xl sm:text-2xl font-semibold text-white leading-snug">
                Sistem Informasi Akademik dan Raport Digital
              </h2>
              <p className="text-sm text-emerald-100 leading-relaxed">
                Platform administrasi pendidikan kesetaraan terpadu untuk pengelolaan peserta
                didik, pendidik, kurikulum Paket A, Paket B, dan Paket C, penilaian formatif
                dan sumatif, modul pemberdayaan serta keterampilan, hingga penerbitan raport PDF resmi.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="bg-white/10 rounded-xl p-4 space-y-1.5">
                <BookOpen className="w-4 h-4 text-[#F4D37E]" />
                <p className="text-sm font-semibold">Paket A, B & C</p>
                <p className="text-xs text-emerald-100">Kelas 4–12 terstruktur per fase</p>
              </div>
              <div className="bg-white/10 rounded-xl p-4 space-y-1.5">
                <FileCheck2 className="w-4 h-4 text-[#F4D37E]" />
                <p className="text-sm font-semibold">Raport PDF A4</p>
                <p className="text-xs text-emerald-100">Cetak satuan & unduh massal ZIP</p>
              </div>
              <div className="bg-white/10 rounded-xl p-4 space-y-1.5">
                <ShieldCheck className="w-4 h-4 text-[#F4D37E]" />
                <p className="text-sm font-semibold">Arsip Google Drive</p>
                <p className="text-xs text-emerald-100">Terintegrasi Google Sheets & Drive</p>
              </div>
            </div>
          </div>

          <div className="border-t border-white/15 pt-5 mt-8 text-xs text-emerald-100 space-y-1">
            <p className="font-medium text-white">{institution.address}</p>
            <p>
              HP. {institution.phone} · Kepala PKBM: {institution.principalName}
              {institution.npsn ? ` · NPSN: ${institution.npsn}` : ''}
            </p>
          </div>
        </div>

        {/* Right Sign-In Panel */}
        <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center bg-white">
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900">Masuk ke Sistem</h3>
              <p className="text-sm text-slate-600 mt-1">
                Gunakan akun Google resmi untuk sinkronisasi basis data dan arsip Google Drive, atau masuk melalui mode pratinjau lokal.
              </p>
            </div>

            {authError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <p className="font-semibold">Gagal Masuk dengan Google</p>
                  <p className="leading-relaxed [overflow-wrap:anywhere]">{authError}</p>
                </div>
                <button
                  type="button"
                  onClick={clearAuthError}
                  className="text-red-500 hover:text-red-800 font-semibold"
                  aria-label="Tutup pesan galat"
                >
                  ×
                </button>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => void loginWithGoogle()}
                disabled={isLoading}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoading ? 'Memproses...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-200" />
                <span className="flex-shrink mx-3 text-xs text-slate-400">atau</span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <button
                type="button"
                onClick={() => enterPreviewMode('admin')}
                className="w-full py-2.5 px-4 bg-[#114B32] hover:bg-[#0b3523] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Masuk Mode Pratinjau Lengkap (Admin)
              </button>
            </div>

            <div className="border-t border-slate-100 pt-4 text-xs text-slate-500 space-y-1.5">
              <p className="font-medium text-slate-700">Hak Akses Berbasis Peran:</p>
              <p>Admin · Kepala PKBM · Wali Kelas · Guru Mata Pelajaran</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
