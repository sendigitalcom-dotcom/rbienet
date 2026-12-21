import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { FIELD_LIMITS } from '../data/demoData';
import type {
  AccountType,
  ClientProfile,
  ProviderProfile,
  UserAccount,
} from '../types/domain';

interface PendingOnboarding {
  fullName: string;
  phone: string;
  accountType: 'client' | 'prestataire';
  organizationName?: string;
  specialty?: string;
  city?: string;
}

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  clientProfile: ClientProfile | null;
  providerProfile: ProviderProfile | null;
  isAdmin: boolean;
  needsRoleSetup: boolean;
  loadingProfile: boolean;
  authError: string | null;
  clearAuthError: () => void;
  refreshProfile: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    accountType: 'client' | 'prestataire';
    organizationName?: string;
    specialty?: string;
    city?: string;
  }) => Promise<void>;
  signInGoogle: (preferredRole?: 'client' | 'prestataire') => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  checkVerificationAndSync: () => Promise<boolean>;
  completeRoleSetup: (input: PendingOnboarding) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PENDING_KEY_PREFIX = 'wellink_pending_onboarding_';

export function translateFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const message = (err as { message?: string })?.message || '';

  if (code === 'auth/operation-not-allowed') {
    return 'La connexion par email/mot de passe doit être activée dans la console Firebase (Authentication > Sign-in method > Email/Mot de passe). Vous pouvez utiliser la connexion Google dès maintenant.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'Cette adresse email est déjà associée à un compte existant.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Adresse email ou mot de passe incorrect.';
  }
  if (code === 'auth/weak-password') {
    return 'Le mot de passe doit contenir au moins 6 caractères.';
  }
  if (code === 'auth/invalid-email') {
    return 'Veuillez saisir une adresse email valide.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'La fenêtre de connexion Google a été fermée avant la validation.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Trop de tentatives. Veuillez patienter quelques instants avant de réessayer.';
  }
  return message || 'Une erreur d’authentification est survenue.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [clientProfile, setClientProfile] = useState<ClientProfile | null>(null);
  const [providerProfile, setProviderProfile] = useState<ProviderProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [needsRoleSetup, setNeedsRoleSetup] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = () => setAuthError(null);

  const createProfileDocs = useCallback(
    async (user: User, onboarding: PendingOnboarding) => {
      const uid = user.uid;
      const isBootstrap =
        user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
        user.emailVerified;

      const finalRole: AccountType = isBootstrap ? 'admin' : onboarding.accountType;
      const safeName = (onboarding.fullName || user.displayName || user.email?.split('@')[0] || 'Utilisateur')
        .trim()
        .slice(0, FIELD_LIMITS.fullNameMax);
      const safeEmail = (user.email || '').trim().slice(0, 150);
      const safePhone = (onboarding.phone || '').trim().slice(0, FIELD_LIMITS.phoneMax);
      const safePhoto = (user.photoURL || '').trim().slice(0, 500);

      const userPath = `users/${uid}`;
      try {
        await setDoc(doc(db, 'users', uid), {
          uid,
          fullName: safeName.length >= 2 ? safeName : 'Utilisateur WELLINK',
          email: safeEmail,
          phone: safePhone,
          accountType: finalRole,
          photoUrl: safePhoto,
          status: 'actif',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, userPath);
      }

      if (isBootstrap) {
        const adminPath = `admins/${uid}`;
        try {
          await setDoc(doc(db, 'admins', uid), {
            uid,
            grantedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, adminPath);
        }
      } else if (finalRole === 'client') {
        const clientPath = `clients/${uid}`;
        try {
          await setDoc(doc(db, 'clients', uid), {
            userId: uid,
            organizationName: (onboarding.organizationName || safeName || 'Organisation')
              .trim()
              .slice(0, FIELD_LIMITS.organizationMax),
            address: '',
            city: (onboarding.city || 'Dakar').trim().slice(0, FIELD_LIMITS.cityMax),
            sector: 'Santé & Bien-être',
            additionalInfo: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, clientPath);
        }
      } else if (finalRole === 'prestataire') {
        const provPath = `providers/${uid}`;
        try {
          await setDoc(doc(db, 'providers', uid), {
            userId: uid,
            professionalName: (onboarding.organizationName || safeName || 'Prestataire WELLINK')
              .trim()
              .slice(0, FIELD_LIMITS.organizationMax),
            specialty: (onboarding.specialty || 'Communication & accompagnement santé')
              .trim()
              .slice(0, FIELD_LIMITS.providerSpecialtyMax),
            skills: ['Accompagnement santé'],
            description:
              'Profil professionnel créé sur WELLINK Com. Complétez votre présentation, vos compétences et vos disponibilités.',
            availabilities: ['Lundi - Vendredi · Sur rendez-vous'],
            city: (onboarding.city || 'Dakar').trim().slice(0, FIELD_LIMITS.cityMax),
            validationStatus: 'en_attente',
            isDemo: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, provPath);
        }
      }
    },
    []
  );

  const loadUserContext = useCallback(
    async (user: User | null) => {
      if (!user) {
        setUserAccount(null);
        setClientProfile(null);
        setProviderProfile(null);
        setIsAdmin(false);
        setNeedsRoleSetup(false);
        return;
      }

      if (!user.emailVerified) {
        setUserAccount(null);
        setClientProfile(null);
        setProviderProfile(null);
        setIsAdmin(false);
        setNeedsRoleSetup(false);
        return;
      }

      setLoadingProfile(true);
      try {
        const userRef = doc(db, 'users', user.uid);
        let userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          const isBootstrap =
            user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
          const pendingRaw = localStorage.getItem(`${PENDING_KEY_PREFIX}${user.uid}`);
          if (isBootstrap) {
            await createProfileDocs(user, {
              fullName: user.displayName || 'Administrateur WELLINK Com',
              phone: '',
              accountType: 'client',
            });
            localStorage.removeItem(`${PENDING_KEY_PREFIX}${user.uid}`);
            userSnap = await getDoc(userRef);
          } else if (pendingRaw) {
            const parsed = JSON.parse(pendingRaw) as PendingOnboarding;
            await createProfileDocs(user, parsed);
            localStorage.removeItem(`${PENDING_KEY_PREFIX}${user.uid}`);
            userSnap = await getDoc(userRef);
          } else {
            setNeedsRoleSetup(true);
            setLoadingProfile(false);
            return;
          }
        }

        if (userSnap.exists()) {
          const accountData = userSnap.data() as UserAccount;
          setUserAccount(accountData);
          setNeedsRoleSetup(false);

          let adminFlag =
            accountData.accountType === 'admin' ||
            user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

          if (!adminFlag) {
            const adminDoc = await getDoc(doc(db, 'admins', user.uid));
            adminFlag = adminDoc.exists();
          } else if (user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
            const adminDoc = await getDoc(doc(db, 'admins', user.uid));
            if (!adminDoc.exists()) {
              await setDoc(doc(db, 'admins', user.uid), {
                uid: user.uid,
                grantedAt: serverTimestamp(),
              });
            }
          }
          setIsAdmin(adminFlag);

          if (accountData.accountType === 'client') {
            const cSnap = await getDoc(doc(db, 'clients', user.uid));
            setClientProfile(cSnap.exists() ? (cSnap.data() as ClientProfile) : null);
            setProviderProfile(null);
          } else if (accountData.accountType === 'prestataire') {
            const pSnap = await getDoc(doc(db, 'providers', user.uid));
            setProviderProfile(pSnap.exists() ? (pSnap.data() as ProviderProfile) : null);
            setClientProfile(null);
          } else {
            setClientProfile(null);
            setProviderProfile(null);
          }
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
      } finally {
        setLoadingProfile(false);
      }
    },
    [createProfileDocs]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      void loadUserContext(user);
    });
    return unsubscribe;
  }, [loadUserContext]);

  const refreshProfile = useCallback(async () => {
    await loadUserContext(auth.currentUser);
  }, [loadUserContext]);

  const signInEmail = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      const msg = translateFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const registerEmail = async (input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    accountType: 'client' | 'prestataire';
    organizationName?: string;
    specialty?: string;
    city?: string;
  }) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
      await updateProfile(cred.user, {
        displayName: input.fullName.trim().slice(0, FIELD_LIMITS.fullNameMax),
      });
      const pending: PendingOnboarding = {
        fullName: input.fullName,
        phone: input.phone,
        accountType: input.accountType,
        organizationName: input.organizationName,
        specialty: input.specialty,
        city: input.city,
      };
      localStorage.setItem(`${PENDING_KEY_PREFIX}${cred.user.uid}`, JSON.stringify(pending));
      await sendEmailVerification(cred.user);
    } catch (error) {
      const msg = translateFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const signInGoogle = async (preferredRole?: 'client' | 'prestataire') => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (preferredRole) {
        const existingSnap = await getDoc(doc(db, 'users', cred.user.uid));
        if (!existingSnap.exists()) {
          const pending: PendingOnboarding = {
            fullName: cred.user.displayName || 'Utilisateur Google',
            phone: '',
            accountType: preferredRole,
          };
          localStorage.setItem(`${PENDING_KEY_PREFIX}${cred.user.uid}`, JSON.stringify(pending));
          await loadUserContext(cred.user);
        }
      }
    } catch (error) {
      const msg = translateFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const sendResetPassword = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      const msg = translateFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    setAuthError(null);
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      const msg = translateFirebaseAuthError(error);
      setAuthError(msg);
      throw new Error(msg);
    }
  };

  const checkVerificationAndSync = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);
    if (updatedUser.emailVerified) {
      await loadUserContext(updatedUser);
      return true;
    }
    return false;
  };

  const completeRoleSetup = async (input: PendingOnboarding) => {
    if (!auth.currentUser) return;
    setLoadingProfile(true);
    try {
      await createProfileDocs(auth.currentUser, input);
      await loadUserContext(auth.currentUser);
    } finally {
      setLoadingProfile(false);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
    setUserAccount(null);
    setClientProfile(null);
    setProviderProfile(null);
    setIsAdmin(false);
    setNeedsRoleSetup(false);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        userAccount,
        clientProfile,
        providerProfile,
        isAdmin,
        needsRoleSetup,
        loadingProfile,
        authError,
        clearAuthError,
        refreshProfile,
        signInEmail,
        registerEmail,
        signInGoogle,
        sendResetPassword,
        resendVerification,
        checkVerificationAndSync,
        completeRoleSetup,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
