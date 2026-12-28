import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  logOut,
  OperationType,
  signInWithGoogle,
} from '../lib/firebase.ts';
import { BOOTSTRAPPED_ADMIN_EMAIL, clipString, LIMITS } from '../lib/validation.ts';
import { authApiFetch, isPostgresBackendActive } from '../lib/apiClient.ts';
import type { UserProfile, UserRole } from '../types/edumanage.ts';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  role: UserRole;
  isBootstrappedAdmin: boolean;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserProfile(user: User): Promise<UserProfile> {
  if (await isPostgresBackendActive()) {
    const res = await authApiFetch<{ user: Omit<UserProfile, 'id'> & { id: string } }>('/api/me');
    return res.user;
  }

  const userRef = doc(db, 'users', user.uid);
  const email = user.email ?? '';
  const isBootAdmin = Boolean(
    user.emailVerified && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );
  const defaultDisplayName = clipString(
    user.displayName || email.split('@')[0] || 'EduManage User',
    LIMITS.DISPLAY_NAME_MAX,
  );

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data() as Omit<UserProfile, 'id'>;
      const effectiveRole: UserRole = isBootAdmin ? 'admin' : data.role;
      return { id: snap.id, ...data, role: effectiveRole };
    }

    const initialRole: UserRole = isBootAdmin ? 'admin' : 'student';
    await setDoc(userRef, {
      uid: user.uid,
      email: clipString(email, LIMITS.EMAIL_MAX),
      displayName: defaultDisplayName,
      role: initialRole,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (isBootAdmin) {
      await setDoc(doc(db, 'admins', user.uid), {
        uid: user.uid,
        email: clipString(email, LIMITS.EMAIL_MAX),
        grantedBy: user.uid,
        createdAt: serverTimestamp(),
      });
    }

    return {
      id: user.uid,
      uid: user.uid,
      email: clipString(email, LIMITS.EMAIL_MAX),
      displayName: defaultDisplayName,
      role: initialRole,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadForUser = async (user: User | null) => {
    if (!user) {
      setFirebaseUser(null);
      setProfile(null);
      setAuthReady(true);
      return;
    }
    try {
      setAuthError(null);
      const synced = await syncUserProfile(user);
      setFirebaseUser(user);
      setProfile(synced);
    } catch (err) {
      console.error('Failed to sync profile:', err);
      setAuthError(
        err instanceof Error
          ? 'Could not initialize your account profile. Please try signing in again.'
          : 'Authentication error.',
      );
      setFirebaseUser(null);
      setProfile(null);
    } finally {
      setAuthReady(true);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      void loadForUser(user);
    });
    return unsub;
  }, []);

  const login = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      setAuthError('Sign-in was canceled or blocked. Please allow popups and try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const logout = async () => {
    await logOut();
    setFirebaseUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await loadForUser(auth.currentUser);
    }
  };

  const isBootstrappedAdmin = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase(),
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        role: profile?.role ?? 'student',
        isBootstrappedAdmin,
        authReady,
        signingIn,
        authError,
        login,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
