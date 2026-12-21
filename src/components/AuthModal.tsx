import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  Building2,
  MapPin,
  Briefcase,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthenticated?: () => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const {
    firebaseUser,
    needsRoleSetup,
    authError,
    clearAuthError,
    signInEmail,
    registerEmail,
    signInGoogle,
    sendResetPassword,
    resendVerification,
    checkVerificationAndSync,
    completeRoleSetup,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [accountType, setAccountType] = useState<'client' | 'prestataire'>('client');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [city, setCity] = useState('Dakar');
  const [submitting, setSubmitting] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetMessages = () => {
    setInfoMsg(null);
    setLocalError(null);
    clearAuthError();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setSubmitting(true);
    try {
      await signInEmail(email, password);
      onAuthenticated?.();
    } catch {
      // handled in context
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (fullName.trim().length < 2) {
      setLocalError('Veuillez saisir votre nom complet.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setSubmitting(true);
    try {
      await registerEmail({
        fullName,
        email,
        password,
        phone,
        accountType,
        organizationName,
        specialty,
        city,
      });
      setInfoMsg(
        'Compte créé. Un email de vérification vient d’être envoyé à votre adresse. Cliquez sur le lien reçu puis actualisez votre statut ci-dessous.'
      );
    } catch {
      // handled in context
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    resetMessages();
    setSubmitting(true);
    try {
      await signInGoogle(mode === 'register' ? accountType : undefined);
      onAuthenticated?.();
    } catch {
      // handled in context
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!email.trim()) {
      setLocalError('Veuillez indiquer votre adresse email.');
      return;
    }
    setSubmitting(true);
    try {
      await sendResetPassword(email);
      setInfoMsg(
        'Si un compte correspond à cette adresse, un lien de réinitialisation du mot de passe vient d’être envoyé.'
      );
    } catch {
      // handled in context
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteRole = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setSubmitting(true);
    try {
      await completeRoleSetup({
        fullName: fullName.trim() || firebaseUser?.displayName || 'Utilisateur WELLINK',
        phone,
        accountType,
        organizationName,
        specialty,
        city,
      });
      onAuthenticated?.();
      onClose();
    } catch {
      setLocalError('Impossible de finaliser le profil. Veuillez réessayer.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCheck = async () => {
    resetMessages();
    setSubmitting(true);
    try {
      const ok = await checkVerificationAndSync();
      if (ok) {
        onAuthenticated?.();
        onClose();
      } else {
        setLocalError(
          'Votre adresse email n’est pas encore marquée comme vérifiée. Ouvrez le lien reçu dans votre boîte mail puis réessayez.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Screen 1: Signed in, awaiting email verification
  if (firebaseUser && !firebaseUser.emailVerified) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 sm:p-8 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="w-11 h-11 rounded-xl bg-[#123447]/10 text-[#123447] flex items-center justify-center mb-4">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Vérifiez votre adresse email
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed mb-5">
            Pour protéger vos données personnelles et accéder à votre espace WELLINK Com,
            veuillez confirmer l’adresse{' '}
            <strong className="text-slate-900">{firebaseUser.email}</strong> via le lien
            envoyé dans votre messagerie.
          </p>

          {(localError || authError) && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {localError || authError}
            </div>
          )}
          {infoMsg && (
            <div className="mb-4 p-3 rounded-lg bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447]">
              {infoMsg}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={submitting}
              onClick={handleVerifyCheck}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" />
              J’ai vérifié mon email — Actualiser
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                resetMessages();
                await resendVerification();
                setInfoMsg('Un nouvel email de vérification a été envoyé.');
              }}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
            >
              Renvoyer l’email de vérification
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOutUser();
                resetMessages();
              }}
              className="w-full px-4 py-2 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Se déconnecter et changer de compte
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Screen 2: Google user verified but first-time role onboarding
  if (firebaseUser && firebaseUser.emailVerified && needsRoleSetup) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 sm:p-8 relative max-h-[90vh] overflow-y-auto">
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <h2 className="text-xl font-bold text-slate-900 mb-1">
            Finaliser votre espace WELLINK Com
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Choisissez votre profil pour accéder aux fonctionnalités adaptées à votre activité.
          </p>

          <form onSubmit={handleCompleteRole} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAccountType('client')}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  accountType === 'client'
                    ? 'border-[#123447] bg-[#123447]/5 text-slate-900'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="text-sm font-semibold">Espace Client</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Demander des services et rendez-vous
                </div>
              </button>
              <button
                type="button"
                onClick={() => setAccountType('prestataire')}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  accountType === 'prestataire'
                    ? 'border-[#159A91] bg-[#F1F6F5] text-[#123447]'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="text-sm font-semibold">Espace Prestataire</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Proposer vos expertises et gérer vos missions
                </div>
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom et prénom
              </label>
              <input
                type="text"
                value={fullName || firebaseUser.displayName || ''}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Téléphone
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+221 ..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ville
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            </div>

            {accountType === 'client' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Structure, clinique ou entreprise
                </label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Nom de votre organisation"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Spécialité principale
                </label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder="Ex. Communication santé, Développement web, Bien-être..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            )}

            {localError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {localError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Création en cours...' : 'Créer mon espace'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 sm:p-8 relative max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {mode !== 'reset' && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                resetMessages();
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                resetMessages();
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Créer un compte
            </button>
          </div>
        )}

        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => {
              setMode('login');
              resetMessages();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour à la connexion
          </button>
        )}

        <h2 className="text-xl font-bold text-slate-900 mb-1">
          {mode === 'login'
            ? 'Accéder à votre espace'
            : mode === 'register'
              ? 'Rejoindre WELLINK Com'
              : 'Réinitialiser le mot de passe'}
        </h2>
        <p className="text-sm text-slate-600 mb-5">
          {mode === 'login'
            ? 'Connectez-vous avec votre email ou votre compte Google.'
            : mode === 'register'
              ? 'Créez un espace client ou prestataire sécurisé.'
              : 'Recevez un lien sécurisé pour définir un nouveau mot de passe.'}
        </p>

        {(localError || authError) && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
            {localError || authError}
          </div>
        )}
        {infoMsg && (
          <div className="mb-4 p-3 rounded-lg bg-[#F1F6F5] border border-[#80B9A0] text-xs text-[#123447] leading-relaxed flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#159A91]" />
            <span>{infoMsg}</span>
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Adresse email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@organisation.sn"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-slate-700">
                  Mot de passe
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    resetMessages();
                  }}
                  className="text-xs text-[#123447] hover:underline cursor-pointer"
                >
                  Mot de passe oublié ?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Type de compte
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAccountType('client')}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    accountType === 'client'
                      ? 'border-[#123447] bg-[#123447]/5 text-[#123447]'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  Client / Structure
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('prestataire')}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    accountType === 'prestataire'
                      ? 'border-[#159A91] bg-[#F1F6F5] text-[#123447]'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  Prestataire expert
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nom et prénom
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Prénom Nom"
                  className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Téléphone
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+221 ..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ville
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                  />
                </div>
              </div>
            </div>

            {accountType === 'client' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Organisation / Structure (optionnel)
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Clinique, cabinet, entreprise..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Spécialité professionnelle
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="Communication santé, Web, Bien-être..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Adresse email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@organisation.sn"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mot de passe (6 caractères min.)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Création du compte...' : 'Créer mon compte'}
            </button>
          </form>
        )}

        {mode === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Adresse email associée au compte
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@organisation.sn"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#123447]/20 focus:border-[#123447]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#123447] text-white text-sm font-medium hover:bg-[#0D2736] transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Envoi en cours...' : 'Envoyer le lien de réinitialisation'}
            </button>
          </form>
        )}

        {mode !== 'reset' && (
          <>
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-500">ou continuer avec</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continuer avec Google
            </button>
          </>
        )}
      </div>
    </div>
  );
}
