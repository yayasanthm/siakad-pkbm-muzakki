/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AcademicProvider, useAcademic } from './context/AcademicContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { AppShell } from './components/AppShell';

const MainRouter: React.FC = () => {
  const { authMode, isLoading, toasts, dismissToast } = useAcademic();

  return (
    <>
      {isLoading && authMode === 'unauthenticated' ? (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 text-center space-y-2">
            <p className="text-sm font-semibold text-[#114B32]">
              Memuat Sistem Informasi Akademik PKBM Muzakki Kotabaru...
            </p>
            <p className="text-xs text-slate-500">
              Menghubungkan autentikasi dan basis data akademik.
            </p>
          </div>
        </div>
      ) : authMode === 'unauthenticated' ? (
        <LoginView />
      ) : (
        <AppShell />
      )}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 no-print"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-2.5 p-3.5 rounded-xl border shadow-md bg-white text-sm ${
                toast.type === 'error'
                  ? 'border-red-200 text-red-900'
                  : toast.type === 'success'
                  ? 'border-emerald-200 text-emerald-950'
                  : 'border-slate-200 text-slate-800'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#114B32] shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              )}
              <p className="flex-1 min-w-0 leading-snug [overflow-wrap:anywhere]">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Tutup notifikasi"
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AcademicProvider>
        <MainRouter />
      </AcademicProvider>
    </ErrorBoundary>
  );
}
