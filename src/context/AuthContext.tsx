import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  sendEmailVerification as sendVerificationEmailToUser,
  reload,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { createProfile, getProfile, updateProfile as updateProfileDoc } from '@/lib/profileService';
import type { AuthContextValue, AuthUser, Profile, SignUpData } from '@/lib/types';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
      if (!mounted) return;
      if (fbUser) {
        const authUser: AuthUser = { id: fbUser.uid, email: fbUser.email ?? '', emailVerified: fbUser.emailVerified };
        setUser(authUser);
        try {
          const p = await getProfile(fbUser.uid);
          if (mounted) setProfile(p);
        } catch (err) {
          console.error('Failed to load profile:', err);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (user) {
      const p = await getProfile(user.id);
      setProfile(p);
    }
  };

  const signUp = async (data: SignUpData) => {
    const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
    await createProfile(cred.user.uid, data);
    await sendVerificationEmailToUser(cred.user);
  };

  const signIn = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified) {
      await firebaseSignOut(auth);
      throw new Error('Please verify your email before logging in.');
    }
    const signedInProfile = await getProfile(cred.user.uid);
    if (!signedInProfile) throw new Error('Your account profile could not be loaded.');
    return signedInProfile.role;
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email, {
      url: `${window.location.origin}/login`,
    });
  };

  const sendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('No signed-in user found.');
    await sendVerificationEmailToUser(auth.currentUser);
  };

  const refreshAuthUser = async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshedUser = {
      id: auth.currentUser.uid,
      email: auth.currentUser.email ?? '',
      emailVerified: auth.currentUser.emailVerified,
    };
    setUser(refreshedUser);
    return refreshedUser.emailVerified;
  };

  const value: AuthContextValue = {
    user,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    resetPassword,
    sendVerificationEmail,
    refreshAuthUser,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

export { updateProfileDoc };
