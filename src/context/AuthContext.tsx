import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  sendEmailVerification as sendVerificationEmailToUser,
  GoogleAuthProvider,
  linkWithPopup,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  unlink,
  reload,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { addParticipantRole, createProfile, getProfile, updateProfile as updateProfileDoc } from '@/lib/profileService';
import type { AuthContextValue, AuthUser, Profile, SignUpData } from '@/lib/types';
import type { ParticipantRole } from '@/lib/roles';
import { isVITStudentEmail } from '@/lib/vitCampus';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper to ensure a Profile exists for any authenticated Firebase user
  const ensureProfile = async (fbUser: FirebaseUser): Promise<Profile> => {
    let p = await getProfile(fbUser.uid);
    if (!p) {
      const email = fbUser.email?.trim().toLowerCase() ?? '';
      const name = fbUser.displayName?.trim() || (email ? email.split('@')[0] : 'EcoLoop User');
      const signupData: SignUpData = {
        full_name: name,
        email,
        password: '',
        phone: '',
        city: isVITStudentEmail(email) ? 'Vellore' : 'Chennai',
        account_type: 'individual',
        roles: ['provider', 'receiver'],
        role: 'receiver',
      };
      p = await createProfile(fbUser.uid, signupData);
    }
    return p;
  };

  useEffect(() => {
    let mounted = true;

    // Check if user is returning from a full-page Google redirect
    getRedirectResult(auth)
      .then(async (result) => {
        if (!mounted || !result || !result.user) return;
        const fbUser = result.user;
        const p = await ensureProfile(fbUser);
        if (mounted) {
          setProfile(p);
          setUser({
            id: fbUser.uid,
            email: fbUser.email ?? '',
            emailVerified: fbUser.emailVerified,
          });
        }
      })
      .catch((err) => {
        console.error('Redirect sign-in error:', err);
      });

    const unsubscribe = onAuthStateChanged(auth, async (fbUser: FirebaseUser | null) => {
      if (!mounted) return;
      if (fbUser) {
        const authUser: AuthUser = { id: fbUser.uid, email: fbUser.email ?? '', emailVerified: fbUser.emailVerified };
        setUser(authUser);
        try {
          const p = await ensureProfile(fbUser);
          if (mounted) setProfile(p);
        } catch (err) {
          console.error('Failed to load/create profile:', err);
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

  const enableRole = async (role: ParticipantRole) => {
    if (!user || !profile || profile.role === 'admin') {
      throw new Error('A participant account is required to enable this mode.');
    }
    if (profile.roles.includes(role)) return;
    await addParticipantRole(user.id, role);
    await refreshProfile();
  };

  const signUp = async (data: SignUpData) => {
    const cred = await createUserWithEmailAndPassword(auth, data.email, data.password);
    await createProfile(cred.user.uid, data);
    if (!isVITStudentEmail(data.email)) {
      await sendVerificationEmailToUser(cred.user);
    }
  };

  const signIn = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified && !isVITStudentEmail(cred.user.email ?? '')) {
      throw new Error('Please verify your email before logging in.');
    }
    const signedInProfile = await getProfile(cred.user.uid);
    if (!signedInProfile) throw new Error('Your account profile could not be loaded.');
    return signedInProfile.role;
  };

  const signInWithGoogleRedirect = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithRedirect(auth, provider);
  };

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    let signedInUser: FirebaseUser | null = auth.currentUser;
    if (
      signedInUser &&
      !signedInUser.providerData.some((item) => item.providerId === GoogleAuthProvider.PROVIDER_ID)
    ) {
      try {
        const linked = await linkWithPopup(signedInUser, provider);
        const googleCredential = GoogleAuthProvider.credentialFromResult(linked);
        if (googleCredential) {
          const reauthenticated = await reauthenticateWithCredential(linked.user, googleCredential);
          signedInUser = reauthenticated.user;
        }
      } catch {
        // Fallback to normal popup if link fails
        signedInUser = (await signInWithPopup(auth, provider)).user;
      }
    } else {
      try {
        signedInUser = (await signInWithPopup(auth, provider)).user;
      } catch (reason) {
        if (
          typeof reason === 'object' &&
          reason !== null &&
          'code' in reason
        ) {
          if (reason.code === 'auth/account-exists-with-different-credential') {
            throw new Error(
              'An EcoLoop account already exists with a different method. Sign in first, then link your Google account.'
            );
          }
          if (reason.code === 'auth/operation-not-allowed') {
            throw new Error(
              'Google Sign-In is not enabled in Firebase Console for this project. Please enable Google under Authentication > Sign-in method.'
            );
          }
          if (reason.code === 'auth/popup-closed-by-user') {
            throw new Error('Google sign-in popup was closed before completing. If Google gave an error, use the Full-Page Redirect button.');
          }
          if (reason.code === 'auth/popup-blocked') {
            throw new Error('Google sign-in popup was blocked by your browser. Please use the Full-Page Redirect button.');
          }
        }
        throw reason;
      }
    }

    if (!signedInUser) throw new Error('Google sign-in did not complete.');

    const p = await ensureProfile(signedInUser);
    if (p.status !== 'active') {
      await firebaseSignOut(auth);
      throw new Error('This EcoLoop account is not active. Contact support for assistance.');
    }
    setProfile(p);
  };

  const linkGoogleToExistingAccount = async (emailInput: string, password: string) => {
    const email = emailInput.trim().toLowerCase();
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const existingProfile = await getProfile(credential.user.uid);
    if (!existingProfile || existingProfile.status !== 'active' || existingProfile.role === 'admin') {
      await firebaseSignOut(auth);
      throw new Error('This active participant account cannot be used for campus access.');
    }
    if (credential.user.providerData.some((item) => item.providerId === GoogleAuthProvider.PROVIDER_ID)) {
      const googleAuth = await reauthenticateWithPopup(credential.user, new GoogleAuthProvider());
      setUser({
        id: googleAuth.user.uid,
        email: googleAuth.user.email ?? email,
        emailVerified: googleAuth.user.emailVerified,
      });
      setProfile(existingProfile);
      return;
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    let linked;
    try {
      linked = await linkWithPopup(credential.user, provider);
    } catch (reason) {
      if (
        typeof reason === 'object' &&
        reason !== null &&
        'code' in reason &&
        reason.code === 'auth/operation-not-allowed'
      ) {
        throw new Error(
          'Google Sign-In is not enabled in Firebase Console for this project. Please enable Google under Authentication > Sign-in method in the Firebase Console.'
        );
      }
      throw reason;
    }
    const googleCredential = GoogleAuthProvider.credentialFromResult(linked);
    if (!googleCredential) throw new Error('Google sign-in did not return a usable credential.');
    const reauthenticated = await reauthenticateWithCredential(linked.user, googleCredential);
    const authUser: AuthUser = {
      id: reauthenticated.user.uid,
      email: reauthenticated.user.email ?? email,
      emailVerified: reauthenticated.user.emailVerified,
    };
    setUser(authUser);
    setProfile(existingProfile);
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
    signInWithGoogle,
    signInWithGoogleRedirect,
    linkGoogleToExistingAccount,
    signOut,
    resetPassword,
    sendVerificationEmail,
    refreshAuthUser,
    refreshProfile,
    enableRole,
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
