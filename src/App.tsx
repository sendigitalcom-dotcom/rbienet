import React, { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { ClientWorkspace } from './components/ClientWorkspace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProviderWorkspace } from './components/ProviderWorkspace';
import { PublicSite } from './components/PublicSite';
import { AuthProvider, useAuth } from './context/AuthContext';
import { I18nProvider } from './i18n';
import type { ServiceItem } from './types/domain';

function AppRouter() {
  const {
    authReady,
    firebaseUser,
    userAccount,
    isAdmin,
    needsRoleSetup,
    loadingProfile,
    signOutUser,
  } = useAuth();

  const [view, setView] = useState<'public' | 'workspace'>('public');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [clientInitialTab, setClientInitialTab] = useState<string>('overview');
  const [preselectedService, setPreselectedService] = useState<ServiceItem | null>(null);

  useEffect(() => {
    if (firebaseUser && (!firebaseUser.emailVerified || needsRoleSetup)) {
      setAuthModalOpen(true);
    }
  }, [firebaseUser, needsRoleSetup]);

  const handleOpenAuth = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleEnterWorkspace = (tab?: 'services' | 'request' | 'appointment') => {
    if (tab) {
      setClientInitialTab(tab === 'services' ? 'catalog' : tab);
    } else {
      setClientInitialTab('overview');
    }
    setView('workspace');
  };

  const handleSelectServiceForRequest = (service: ServiceItem) => {
    setPreselectedService(service);
    setClientInitialTab('request');
    setView('workspace');
  };

  const isAuthenticatedAndReady = Boolean(
    authReady && firebaseUser && firebaseUser.emailVerified && userAccount && !needsRoleSetup
  );

  if (view === 'workspace' && loadingProfile) {
    return (
      <div className="min-h-screen bg-[#F1F6F5] flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">
          Chargement de votre espace personnel WELLINK Com...
        </div>
      </div>
    );
  }

  if (view === 'workspace' && isAuthenticatedAndReady && userAccount) {
    if (userAccount.status === 'suspendu') {
      return (
        <div className="min-h-screen bg-[#F1F6F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
            <h1 className="text-lg font-bold text-slate-900">Compte suspendu</h1>
            <p className="text-sm text-slate-600">
              Votre accès a été temporairement suspendu par l’administration WELLINK Com.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setView('public')}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium cursor-pointer"
              >
                Retour au site
              </button>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="px-4 py-2 rounded-lg bg-[#123447] text-white text-xs font-medium cursor-pointer"
              >
                Se déconnecter
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (isAdmin) {
      return <AdminDashboard onBackToSite={() => setView('public')} />;
    }

    if (userAccount.accountType === 'prestataire') {
      return <ProviderWorkspace onBackToSite={() => setView('public')} />;
    }

    return (
      <ClientWorkspace
        initialTab={clientInitialTab}
        preselectedService={preselectedService}
        onBackToSite={() => {
          setPreselectedService(null);
          setView('public');
        }}
      />
    );
  }

  return (
    <>
      <PublicSite
        onOpenAuth={handleOpenAuth}
        onEnterWorkspace={handleEnterWorkspace}
        onSelectServiceForRequest={handleSelectServiceForRequest}
      />
      <AuthModal
        isOpen={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          setAuthModalOpen(false);
          setView('workspace');
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <I18nProvider>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
