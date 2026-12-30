import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
  arrayUnion
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import UsernameModal from '../components/UsernameModal';
import {
  normalizeEmail,
  normalizeUsername,
  setCrossSubdomainIdentityCookie,
  clearCrossSubdomainIdentityCookie
} from '../utils/subsidiarySync';

const AuthContext = createContext(null);

const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours max session lifetime
const SESSION_IDLE_TIMEOUT_MS = 8 * 60 * 60 * 1000; // 8 hours inactivity timeout
const SESSION_STARTED_KEY = 'jtg_session_started_at';
const LAST_ACTIVITY_KEY = 'jtg_last_activity_at';
const ACTIVITY_THROTTLE_MS = 30 * 1000;

const readTimestamp = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
};

const writeTimestamp = (key, value) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage quota / private mode errors
  }
};

const clearSessionTimestamps = () => {
  try {
    localStorage.removeItem(SESSION_STARTED_KEY);
    localStorage.removeItem(LAST_ACTIVITY_KEY);
  } catch {
    // Ignore storage errors
  }
};

const markSessionStarted = (timestamp = Date.now()) => {
  writeTimestamp(SESSION_STARTED_KEY, timestamp);
  writeTimestamp(LAST_ACTIVITY_KEY, timestamp);
};

const isSessionExpiredForUser = (firebaseUser) => {
  if (!firebaseUser) return false;

  const now = Date.now();
  const lastSignInMs = firebaseUser.metadata?.lastSignInTime
    ? Date.parse(firebaseUser.metadata.lastSignInTime)
    : NaN;
  const hasValidLastSignIn = Number.isFinite(lastSignInMs) && lastSignInMs > 0;

  let sessionStartedMs = readTimestamp(SESSION_STARTED_KEY);
  let lastActivityMs = readTimestamp(LAST_ACTIVITY_KEY);

  // If Firebase reports a newer sign-in than localStorage (fresh login/popup), reset timers
  if (hasValidLastSignIn && (!sessionStartedMs || lastSignInMs > sessionStartedMs + 5000)) {
    sessionStartedMs = lastSignInMs;
    lastActivityMs = Math.max(lastSignInMs, now - 1000);
    writeTimestamp(SESSION_STARTED_KEY, sessionStartedMs);
    writeTimestamp(LAST_ACTIVITY_KEY, lastActivityMs);
  }

  const effectiveStartMs = hasValidLastSignIn ? lastSignInMs : sessionStartedMs;
  if (!effectiveStartMs) {
    return true;
  }

  if (now - effectiveStartMs > SESSION_MAX_AGE_MS) {
    return true;
  }

  const effectiveActivityMs = lastActivityMs || effectiveStartMs;
  if (now - effectiveActivityMs > SESSION_IDLE_TIMEOUT_MS) {
    return true;
  }

  return false;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [suggestedUsername, setSuggestedUsername] = useState('');

  // Helper to load cached username from localStorage if Firestore has permission restrictions
  const getCachedUsername = (uid, email = '') => {
    try {
      const byUid = localStorage.getItem(`jtg_username_${uid}`);
      if (byUid) return byUid;
      const cleanEmail = normalizeEmail(email);
      return cleanEmail ? localStorage.getItem(`jtg_username_email_${cleanEmail}`) : null;
    } catch {
      return null;
    }
  };

  const setCachedUsername = (uid, username, email = '') => {
    try {
      if (uid) localStorage.setItem(`jtg_username_${uid}`, username);
      const cleanEmail = normalizeEmail(email);
      if (cleanEmail) localStorage.setItem(`jtg_username_email_${cleanEmail}`, username);
    } catch (e) {
      console.warn('Could not cache username to localStorage:', e);
    }
  };

  // Collect all username records associated with an email across users, email_usernames, and usernames
  const collectEmailRecords = useCallback(async (email) => {
    const cleanEmail = normalizeEmail(email);
    const result = {
      emailDoc: null,
      userDocs: [],
      usernameDocs: []
    };
    if (!cleanEmail) return result;

    try {
      const emailDocSnap = await getDoc(doc(db, 'email_usernames', cleanEmail));
      if (emailDocSnap.exists()) {
        result.emailDoc = emailDocSnap.data();
      }
    } catch (err) {
      console.warn('Email username index lookup skipped or restricted:', err);
    }

    try {
      const usersSnapshot = await getDocs(
        query(collection(db, 'users'), where('email', '==', cleanEmail))
      );
      result.userDocs = usersSnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ref: docSnap.ref,
        data: docSnap.data()
      }));
    } catch (err) {
      console.warn('Users email query skipped or restricted:', err);
    }

    try {
      const usernamesSnapshot = await getDocs(
        query(collection(db, 'usernames'), where('email', '==', cleanEmail))
      );
      result.usernameDocs = usernamesSnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ref: docSnap.ref,
        data: docSnap.data()
      }));
    } catch (err) {
      console.warn('Usernames email query skipped or restricted:', err);
    }

    return result;
  }, []);

  // Propagate dominant username across Firestore, delete conflicting username records, and update local/cookie state
  const syncUsernameAcrossSubsidiaries = useCallback(
    async ({
      uid,
      email,
      username,
      displayName,
      staleUsernames = [],
      source = 'jtg-ecosystem'
    }) => {
      const cleanUsername = normalizeUsername(username);
      const cleanEmail = normalizeEmail(email);
      if (!cleanUsername) return;

      setCachedUsername(uid, cleanUsername, cleanEmail);
      setCrossSubdomainIdentityCookie(cleanUsername, cleanEmail);

      const syncTimestamp = new Date().toISOString();
      const staleSet = new Set(
        staleUsernames.map((u) => normalizeUsername(u)).filter((u) => u && u !== cleanUsername)
      );

      // Reserve the canonical username in usernames/{cleanUsername}
      try {
        await setDoc(
          doc(db, 'usernames', cleanUsername),
          {
            username: cleanUsername,
            uid: uid || '',
            email: cleanEmail,
            source,
            updatedAt: syncTimestamp
          },
          { merge: true }
        );
      } catch (err) {
        console.warn('Username reservation sync skipped or restricted:', err);
      }

      if (cleanEmail) {
        try {
          await setDoc(
            doc(db, 'email_usernames', cleanEmail),
            {
              email: cleanEmail,
              username: cleanUsername,
              displayName: displayName || cleanUsername,
              uid: uid || '',
              source,
              updatedAt: syncTimestamp
            },
            { merge: true }
          );
        } catch (err) {
          console.warn('Email username index sync skipped or restricted:', err);
        }

        try {
          const usersSnapshot = await getDocs(
            query(collection(db, 'users'), where('email', '==', cleanEmail))
          );
          await Promise.all(
            usersSnapshot.docs.map((docSnap) => {
              const docData = docSnap.data() || {};
              const existingHandle = normalizeUsername(docData.username);
              if (existingHandle && existingHandle !== cleanUsername) {
                staleSet.add(existingHandle);
              }
              if (docSnap.id === uid && existingHandle === cleanUsername) {
                return Promise.resolve();
              }
              const shouldUpdateDisplay =
                !docData.displayName ||
                (existingHandle && docData.displayName.toLowerCase() === existingHandle);
              return updateDoc(docSnap.ref, {
                username: cleanUsername,
                displayName: shouldUpdateDisplay ? displayName || cleanUsername : docData.displayName,
                ecosystemPrimary: docSnap.id === uid ? true : docData.ecosystemPrimary || false,
                source,
                updatedAt: syncTimestamp
              });
            })
          );
        } catch (err) {
          console.warn('Cross-doc email username sync skipped or restricted:', err);
        }

        try {
          const usernamesSnapshot = await getDocs(
            query(collection(db, 'usernames'), where('email', '==', cleanEmail))
          );
          usernamesSnapshot.docs.forEach((docSnap) => {
            if (docSnap.id !== cleanUsername) {
              staleSet.add(docSnap.id);
            }
          });
        } catch (err) {
          console.warn('Stale username lookup skipped or restricted:', err);
        }
      }

      // Delete any non-dominant / conflicting username reservations
      await Promise.all(
        Array.from(staleSet).map(async (staleHandle) => {
          try {
            await deleteDoc(doc(db, 'usernames', staleHandle));
          } catch (err) {
            console.warn(`Could not delete stale username "${staleHandle}":`, err);
          }
        })
      );
    },
    []
  );

  // Fetch or reconcile user document in Firestore; JTG Ecosystem username is dominant on conflict
  const fetchUserData = useCallback(
    async (firebaseUser) => {
      if (!firebaseUser) {
        setUserData(null);
        setShowUsernameModal(false);
        return null;
      }

      const cleanEmail = normalizeEmail(firebaseUser.email);
      const cached = getCachedUsername(firebaseUser.uid, cleanEmail);

      let primaryUserData = null;
      try {
        const userDocSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDocSnap.exists()) {
          primaryUserData = userDocSnap.data();
        }
      } catch (err) {
        console.warn('Firestore user lookup restricted or permission denied; using local/auth profile fallback.', err);
      }

      const records = await collectEmailRecords(cleanEmail);
      const primaryHandle = normalizeUsername(primaryUserData?.username);

      const ecosystemTaggedUserDoc = records.userDocs.find(
        (entry) =>
          (entry.data?.ecosystemPrimary || entry.data?.source === 'jtg-ecosystem') &&
          normalizeUsername(entry.data?.username)
      );
      const fallbackUserDoc = records.userDocs.find((entry) =>
        normalizeUsername(entry.data?.username)
      );
      const emailIndexHandle = normalizeUsername(records.emailDoc?.username);
      const usernameDocHandle = normalizeUsername(records.usernameDocs[0]?.id);

      // JTG Ecosystem username takes precedence whenever conflicting usernames exist for this email
      const dominantUsername =
        primaryHandle ||
        normalizeUsername(ecosystemTaggedUserDoc?.data?.username) ||
        (records.emailDoc?.source === 'jtg-ecosystem' ? emailIndexHandle : '') ||
        emailIndexHandle ||
        normalizeUsername(fallbackUserDoc?.data?.username) ||
        usernameDocHandle ||
        normalizeUsername(cached);

      if (dominantUsername) {
        const collectedHandles = new Set([
          primaryHandle,
          emailIndexHandle,
          ...records.userDocs.map((entry) => normalizeUsername(entry.data?.username)),
          ...records.usernameDocs.map((entry) => normalizeUsername(entry.id))
        ]);
        const conflictingHandles = Array.from(collectedHandles).filter(
          (handle) => handle && handle !== dominantUsername
        );

        const resolvedDisplayName =
          primaryUserData?.displayName && !conflictingHandles.includes(primaryUserData.displayName.toLowerCase())
            ? primaryUserData.displayName
            : records.emailDoc?.displayName && !conflictingHandles.includes(records.emailDoc.displayName.toLowerCase())
            ? records.emailDoc.displayName
            : firebaseUser.displayName && !conflictingHandles.includes(firebaseUser.displayName.toLowerCase())
            ? firebaseUser.displayName
            : dominantUsername;

        const reconciledData = {
          ...(primaryUserData || {}),
          uid: firebaseUser.uid,
          email: cleanEmail || firebaseUser.email || '',
          username: dominantUsername,
          displayName: resolvedDisplayName,
          photoURL: primaryUserData?.photoURL || firebaseUser.photoURL || '',
          ecosystemPrimary: true,
          source: 'jtg-ecosystem',
          updatedAt: primaryUserData?.updatedAt || new Date().toISOString()
        };

        const needsSync =
          conflictingHandles.length > 0 ||
          !primaryHandle ||
          emailIndexHandle !== dominantUsername ||
          records.usernameDocs.every((entry) => entry.id !== dominantUsername);

        if (needsSync) {
          try {
            await setDoc(doc(db, 'users', firebaseUser.uid), reconciledData, { merge: true });
          } catch (err) {
            console.warn('Could not persist reconciled dominant username to user doc:', err);
          }
          await syncUsernameAcrossSubsidiaries({
            uid: firebaseUser.uid,
            email: cleanEmail,
            username: dominantUsername,
            displayName: resolvedDisplayName,
            staleUsernames: conflictingHandles,
            source: 'jtg-ecosystem'
          });
        } else {
          setCachedUsername(firebaseUser.uid, dominantUsername, cleanEmail);
          setCrossSubdomainIdentityCookie(dominantUsername, cleanEmail);
        }

        setUserData(reconciledData);
        setShowUsernameModal(false);
        return reconciledData;
      }

      // User needs to claim a unique username
      setUserData(null);
      const baseSuggestion = (
        firebaseUser.email?.split('@')[0]?.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() ||
        'trader'
      ).slice(0, 15);

      setSuggestedUsername(baseSuggestion);
      setShowUsernameModal(true);
      return null;
    },
    [collectEmailRecords, syncUsernameAcrossSubsidiaries]
  );

  const expireSession = useCallback(async () => {
    clearSessionTimestamps();
    clearCrossSubdomainIdentityCookie();
    setSessionExpired(true);
    setUser(null);
    setUserData(null);
    setShowUsernameModal(false);
    try {
      await signOut(auth);
    } catch (error) {
      console.warn('Error signing out expired session:', error);
    }
  }, []);

  // Listen for auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        if (isSessionExpiredForUser(currentUser)) {
          await expireSession();
          setLoading(false);
          return;
        }
        setSessionExpired(false);
        setUser(currentUser);
        try {
          await fetchUserData(currentUser);
        } catch (err) {
          console.error('Error in onAuthStateChanged profile lookup:', err);
        }
      } else {
        setUser(null);
        setUserData(null);
        setShowUsernameModal(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [fetchUserData, expireSession]);

  // Monitor session expiry across inactivity, tab switches, and elapsed time
  useEffect(() => {
    if (!user) return undefined;

    let lastRecordedActivity = readTimestamp(LAST_ACTIVITY_KEY) || Date.now();

    const recordActivity = () => {
      const now = Date.now();
      if (now - lastRecordedActivity >= ACTIVITY_THROTTLE_MS) {
        lastRecordedActivity = now;
        writeTimestamp(LAST_ACTIVITY_KEY, now);
      }
    };

    const verifySession = () => {
      const activeUser = auth.currentUser || user;
      if (isSessionExpiredForUser(activeUser)) {
        expireSession();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        verifySession();
      }
    };

    const handleStorage = (event) => {
      if (event.key === SESSION_STARTED_KEY && !event.newValue) {
        expireSession();
      }
    };

    const activityEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    activityEvents.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));
    window.addEventListener('focus', verifySession);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorage);

    const intervalId = window.setInterval(verifySession, 60 * 1000);

    return () => {
      activityEvents.forEach((evt) => window.removeEventListener(evt, recordActivity));
      window.removeEventListener('focus', verifySession);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorage);
      window.clearInterval(intervalId);
    };
  }, [user, expireSession]);

  // Keep userData and subdomain cookie synced in real time across JTG Ecosystem and subsidiaries
  useEffect(() => {
    if (!user?.uid) return undefined;

    const cleanEmail = normalizeEmail(user.email || userData?.email);
    const userDocRef = doc(db, 'users', user.uid);

    const unsubscribeUser = onSnapshot(
      userDocRef,
      (docSnap) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data();
        const nextHandle = normalizeUsername(data?.username);
        if (nextHandle) {
          setUserData(data);
          setCachedUsername(user.uid, nextHandle, cleanEmail);
          setCrossSubdomainIdentityCookie(nextHandle, cleanEmail);
          setShowUsernameModal(false);
        }
      },
      (err) => {
        console.warn('Realtime user profile listener skipped or restricted:', err);
      }
    );

    let unsubscribeEmail = () => {};
    if (cleanEmail) {
      const emailDocRef = doc(db, 'email_usernames', cleanEmail);
      unsubscribeEmail = onSnapshot(
        emailDocRef,
        async (docSnap) => {
          if (!docSnap.exists()) return;
          const indexData = docSnap.data();
          const indexHandle = normalizeUsername(indexData?.username);
          const localHandle = normalizeUsername(userData?.username || getCachedUsername(user.uid, cleanEmail));
          if (!indexHandle || !localHandle || indexHandle === localHandle) return;

          const indexUpdatedMs = indexData?.updatedAt ? Date.parse(indexData.updatedAt) : 0;
          const localUpdatedMs = userData?.updatedAt ? Date.parse(userData.updatedAt) : 0;

          // If a subsidiary explicitly updated the username more recently, adopt & sync it;
          // otherwise JTG Ecosystem remains dominant and removes the conflicting username.
          if (indexData?.source !== 'jtg-ecosystem' && indexUpdatedMs > localUpdatedMs) {
            try {
              await setDoc(
                userDocRef,
                {
                  username: indexHandle,
                  displayName: indexData.displayName || indexHandle,
                  updatedAt: indexData.updatedAt
                },
                { merge: true }
              );
            } catch (err) {
              console.warn('Could not sync subsidiary username update to user doc:', err);
            }
            await syncUsernameAcrossSubsidiaries({
              uid: user.uid,
              email: cleanEmail,
              username: indexHandle,
              displayName: indexData.displayName || indexHandle,
              staleUsernames: [localHandle],
              source: indexData.source || 'subsidiary'
            });
          } else {
            await syncUsernameAcrossSubsidiaries({
              uid: user.uid,
              email: cleanEmail,
              username: localHandle,
              displayName: userData?.displayName || localHandle,
              staleUsernames: [indexHandle],
              source: 'jtg-ecosystem'
            });
          }
        },
        (err) => {
          console.warn('Realtime email username listener skipped or restricted:', err);
        }
      );
    }

    return () => {
      unsubscribeUser();
      unsubscribeEmail();
    };
  }, [user?.uid, user?.email, userData?.email, userData?.username, userData?.displayName, userData?.updatedAt, syncUsernameAcrossSubsidiaries]);

  // Check username availability across both users and usernames collections
  const checkUsernameAvailable = async (username) => {
    const cleanUsername = normalizeUsername(username);
    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      throw new Error('Username can only contain letters, numbers, and underscores.');
    }
    if (cleanUsername.length < 3 || cleanUsername.length > 20) {
      throw new Error('Username must be between 3 and 20 characters.');
    }

    const currentEmail = normalizeEmail(user?.email);

    try {
      const usernameDocSnap = await getDoc(doc(db, 'usernames', cleanUsername));
      if (usernameDocSnap.exists()) {
        const reserved = usernameDocSnap.data();
        const reservedEmail = normalizeEmail(reserved?.email);
        const ownedBySelf =
          (user && reserved?.uid === user.uid) ||
          (currentEmail && reservedEmail === currentEmail);
        if (!ownedBySelf) {
          throw new Error(`@${cleanUsername} is already taken. Please pick another username.`);
        }
      }
    } catch (err) {
      if (err.message && err.message.includes('already taken')) {
        throw err;
      }
      console.warn('Usernames reservation lookup skipped or restricted:', err);
    }

    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('username', '==', cleanUsername));
      const querySnapshot = await getDocs(q);

      const isTaken = querySnapshot.docs.some((docSnap) => {
        if (user && docSnap.id === user.uid) return false;
        const docEmail = normalizeEmail(docSnap.data()?.email);
        if (currentEmail && docEmail === currentEmail) return false;
        return true;
      });
      if (isTaken) {
        throw new Error(`@${cleanUsername} is already taken. Please pick another username.`);
      }
    } catch (err) {
      if (err.message && err.message.includes('already taken')) {
        throw err;
      }
      console.warn('Firestore availability query skipped or restricted:', err);
    }

    return true;
  };

  // Google sign in trigger
  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      markSessionStarted();
      setSessionExpired(false);
      const profile = await fetchUserData(result.user);
      return { user: result.user, profile };
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Email & Password Sign Up with verification email
  const signUpWithEmail = async (email, password, desiredUsername) => {
    setLoading(true);
    try {
      let cleanUsername = desiredUsername?.trim().toLowerCase();
      if (cleanUsername) {
        await checkUsernameAvailable(cleanUsername);
      } else {
        cleanUsername = (
          email.split('@')[0]?.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase() || 'trader'
        ).slice(0, 15);
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const newUser = userCredential.user;
      markSessionStarted();
      setSessionExpired(false);

      try {
        await updateProfile(newUser, { displayName: cleanUsername });
      } catch (e) {
        console.warn('Could not update profile display name:', e);
      }

      const cleanEmail = normalizeEmail(newUser.email || email);

      const newUserData = {
        uid: newUser.uid,
        email: cleanEmail,
        displayName: cleanUsername,
        photoURL: '',
        username: cleanUsername,
        ecosystemPrimary: true,
        source: 'jtg-ecosystem',
        createdAt: serverTimestamp(),
        updatedAt: new Date().toISOString(),
        journal: {},
        education: {},
        themes: {},
        advisory: {}
      };

      try {
        const userDocRef = doc(db, 'users', newUser.uid);
        await setDoc(userDocRef, newUserData);
      } catch (firestoreErr) {
        console.warn('Firestore write restricted or permission denied; cached profile locally.', firestoreErr);
      }

      await syncUsernameAcrossSubsidiaries({
        uid: newUser.uid,
        email: cleanEmail,
        username: cleanUsername,
        displayName: cleanUsername,
        source: 'jtg-ecosystem'
      });

      try {
        await sendEmailVerification(newUser);
      } catch (verifErr) {
        console.warn('Failed to dispatch email verification link:', verifErr);
      }

      setUser(newUser);
      setUserData(newUserData);
      setShowUsernameModal(false);

      return {
        user: newUser,
        profile: newUserData,
        needsEmailVerification: true
      };
    } catch (error) {
      console.error('Sign Up Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Email & Password Login
  const loginWithEmail = async (email, password) => {
    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      markSessionStarted();
      setSessionExpired(false);
      const profile = await fetchUserData(userCredential.user);
      return { user: userCredential.user, profile };
    } catch (error) {
      console.error('Email Sign-In Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Resend Email Verification Link
  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    } else {
      throw new Error('Please sign in first to resend a verification email.');
    }
  };

  // Reload user to check emailVerified status
  const checkEmailVerified = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      return auth.currentUser.emailVerified;
    }
    return false;
  };

  // Password reset
  const resetPassword = async (email) => {
    return sendPasswordResetEmail(auth, email);
  };

  // Sign out trigger
  const logout = async () => {
    try {
      clearSessionTimestamps();
      clearCrossSubdomainIdentityCookie();
      setSessionExpired(false);
      await signOut(auth);
      setUser(null);
      setUserData(null);
      setShowUsernameModal(false);
    } catch (error) {
      console.error('Logout Error:', error);
      throw error;
    }
  };

  // Claim and verify username
  const claimUsername = async (chosenUsername) => {
    if (!user) {
      throw new Error('You must be signed in to claim a username.');
    }

    const cleanUsername = normalizeUsername(chosenUsername);
    const cleanEmail = normalizeEmail(user.email);
    await checkUsernameAvailable(cleanUsername);

    try {
      await updateProfile(user, { displayName: cleanUsername });
    } catch (e) {
      console.warn('Could not update display name:', e);
    }

    const newUserData = {
      uid: user.uid,
      email: cleanEmail,
      displayName: cleanUsername,
      photoURL: user.photoURL || '',
      username: cleanUsername,
      ecosystemPrimary: true,
      source: 'jtg-ecosystem',
      createdAt: serverTimestamp(),
      updatedAt: new Date().toISOString(),
      journal: {},
      education: {},
      themes: {},
      advisory: {}
    };

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, newUserData);
    } catch (firestoreErr) {
      console.warn('Firestore setDoc restricted or permission denied; cached profile locally.', firestoreErr);
    }

    await syncUsernameAcrossSubsidiaries({
      uid: user.uid,
      email: cleanEmail,
      username: cleanUsername,
      displayName: cleanUsername,
      source: 'jtg-ecosystem'
    });

    setUserData(newUserData);
    setShowUsernameModal(false);
    return newUserData;
  };

  // Update Profile & Change Username with Uniqueness & Release of Old Handle
  const updateUserProfile = async (newDisplayName, newDesiredUsername) => {
    if (!user) {
      throw new Error('You must be signed in to update your profile.');
    }

    const cleanEmail = normalizeEmail(user.email);
    const currentUsername = userData?.username || getCachedUsername(user.uid, cleanEmail) || '';
    const cleanNewUsername = normalizeUsername(newDesiredUsername);

    // If changing username, verify uniqueness and release previous handle
    if (cleanNewUsername && cleanNewUsername !== currentUsername) {
      await checkUsernameAvailable(cleanNewUsername);
    }

    const finalUsername = cleanNewUsername || currentUsername;
    const trimmedDisplay = newDisplayName?.trim() || '';
    const finalDisplayName =
      !trimmedDisplay || (currentUsername && trimmedDisplay === currentUsername)
        ? finalUsername
        : trimmedDisplay;

    // Update Firebase Auth
    try {
      await updateProfile(user, { displayName: finalDisplayName });
    } catch (e) {
      console.warn('Could not update auth displayName:', e);
    }

    const updatedData = {
      ...userData,
      uid: user.uid,
      email: cleanEmail,
      displayName: finalDisplayName,
      username: finalUsername,
      ecosystemPrimary: true,
      source: 'jtg-ecosystem',
      updatedAt: new Date().toISOString()
    };

    const firestorePayload = {
      ...updatedData,
      ...(currentUsername && currentUsername !== finalUsername
        ? {
            previousUsernames: arrayUnion({
              username: currentUsername,
              releasedAt: new Date().toISOString()
            })
          }
        : {})
    };

    // Update Firestore user document
    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, firestorePayload, { merge: true });
    } catch (err) {
      console.warn('Firestore updateDoc restricted; updated profile locally.', err);
    }

    await syncUsernameAcrossSubsidiaries({
      uid: user.uid,
      email: cleanEmail,
      username: finalUsername,
      displayName: finalDisplayName,
      staleUsernames: currentUsername && currentUsername !== finalUsername ? [currentUsername] : [],
      source: 'jtg-ecosystem'
    });

    setUserData(updatedData);
    return updatedData;
  };

  const value = {
    user,
    userData,
    loading,
    sessionExpired,
    clearSessionExpired: () => setSessionExpired(false),
    loginWithGoogle,
    loginWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    checkEmailVerified,
    resetPassword,
    logout,
    claimUsername,
    updateUserProfile,
    checkUsernameAvailable,
    setShowUsernameModal
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      <UsernameModal
        isOpen={showUsernameModal}
        onSubmit={claimUsername}
        onLogout={logout}
        userEmail={user?.email}
        initialSuggestedUsername={suggestedUsername}
      />
    </AuthContext.Provider>
  );
};

export default AuthContext;
