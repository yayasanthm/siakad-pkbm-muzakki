/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AcademicProvider, useAcademic } from './context/AcademicContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { AppShell } from './components/AppShell';

const MainRouter: React.FC = () => {
  const { authMode, isLoading } = useAcademic();

  if (isLoading && authMode === 'unauthenticated') {
    return (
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
    );
  }

  if (authMode === 'unauthenticated') {
    return <LoginView />;
  }

  return <AppShell />;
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
