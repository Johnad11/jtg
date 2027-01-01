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
  updateProfile,
  deleteUser
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  runTransaction,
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

const DEFAULT_TRADING_STYLE = 'Day Trader';
const DEFAULT_PREFERRED_PAIR = 'XAUUSD (Gold)';
const DEFAULT_BIO = 'Focused on clean risk management and steady execution.';

const pickFirstNonEmpty = (...values) => {
  for (const val of values) {
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
};

const mergeToolBuckets = (docs = [], key) =>
  docs.reduce((acc, item) => {
    const bucket = item && typeof item[key] === 'object' && item[key] !== null ? item[key] : null;
    return bucket ? { ...acc, ...bucket } : acc;
  }, {});

const toEpochMs = (timestampLike) => {
  if (!timestampLike) return 0;
  if (typeof timestampLike === 'number' && Number.isFinite(timestampLike)) return timestampLike;
  if (typeof timestampLike === 'string') {
    const parsed = Date.parse(timestampLike);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof timestampLike?.toMillis === 'function') {
    return timestampLike.toMillis();
  }
  if (typeof timestampLike?.seconds === 'number') {
    return timestampLike.seconds * 1000;
  }
  return 0;
};

const isPasswordAccountUnverified = (firebaseUser) => {
  if (!firebaseUser) return false;
  const usesPassword = firebaseUser.providerData?.some((p) => p.providerId === 'password');
  return Boolean(usesPassword && !firebaseUser.emailVerified);
};

// eslint-disable-next-line react-refresh/only-export-components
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
  const [emailVerified, setEmailVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [showUsernameModal, setShowUsernameModal] = useState(false);
  const [suggestedUsername, setSuggestedUsername] = useState('');

  const getCachedProfileExtras = (uid) => {
    try {
      const raw = localStorage.getItem(`jtg_profile_extras_${uid}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const setCachedProfileExtras = (uid, extras) => {
    try {
      if (uid) {
        localStorage.setItem(`jtg_profile_extras_${uid}`, JSON.stringify(extras));
      }
    } catch (e) {
      console.warn('Could not cache profile extras to localStorage:', e);
    }
  };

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

  // Collect all username and profile records associated with an email across email_usernames, users, and usernames
  const collectEmailRecords = useCallback(async (email, rawEmail = '') => {
    const cleanEmail = normalizeEmail(email);
    const trimmedRawEmail = rawEmail ? rawEmail.trim() : '';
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
      const seenUserIds = new Set();
      const queries = [query(collection(db, 'users'), where('email', '==', cleanEmail))];
      if (trimmedRawEmail && trimmedRawEmail !== cleanEmail) {
        queries.push(query(collection(db, 'users'), where('email', '==', trimmedRawEmail)));
      }
      const snapshots = await Promise.all(queries.map((q) => getDocs(q)));
      snapshots.forEach((snap) => {
        snap.docs.forEach((docSnap) => {
          if (!seenUserIds.has(docSnap.id)) {
            seenUserIds.add(docSnap.id);
            result.userDocs.push({
              id: docSnap.id,
              ref: docSnap.ref,
              data: docSnap.data()
            });
          }
        });
      });
    } catch (err) {
      console.warn('Users email query skipped or restricted:', err);
    }

    try {
      const seenHandles = new Set();
      const queries = [query(collection(db, 'usernames'), where('email', '==', cleanEmail))];
      if (trimmedRawEmail && trimmedRawEmail !== cleanEmail) {
        queries.push(query(collection(db, 'usernames'), where('email', '==', trimmedRawEmail)));
      }
      const snapshots = await Promise.all(queries.map((q) => getDocs(q)));
      snapshots.forEach((snap) => {
        snap.docs.forEach((docSnap) => {
          if (!seenHandles.has(docSnap.id)) {
            seenHandles.add(docSnap.id);
            result.usernameDocs.push({
              id: docSnap.id,
              ref: docSnap.ref,
              data: docSnap.data()
            });
          }
        });
      });
    } catch (err) {
      console.warn('Usernames email query skipped or restricted:', err);
    }

    return result;
  }, []);

  // Atomically reserve a username in usernames/{handle} and release owned stale handles
  const reserveUsernameAtomically = useCallback(
    async ({ uid, email, username, staleUsernames = [], source = 'jtg-ecosystem', isVerified = true }) => {
      const cleanUsername = normalizeUsername(username);
      const cleanEmail = normalizeEmail(email);
      if (!cleanUsername || !uid) return;

      const syncTimestamp = new Date().toISOString();
      const targetRef = doc(db, 'usernames', cleanUsername);
      const staleHandles = Array.from(
        new Set(staleUsernames.map((h) => normalizeUsername(h)).filter((h) => h && h !== cleanUsername))
      );

      try {
        await runTransaction(db, async (transaction) => {
          const targetSnap = await transaction.get(targetRef);
          if (targetSnap.exists()) {
            const reserved = targetSnap.data() || {};
            const reservedEmail = normalizeEmail(reserved.email);
            const ownedByUser =
              reserved.uid === uid || (isVerified && cleanEmail && reservedEmail === cleanEmail);
            if (!ownedByUser) {
              throw new Error(`@${cleanUsername} is already taken. Please pick another username.`);
            }
          }

          const staleSnaps = await Promise.all(
            staleHandles.map((handle) => transaction.get(doc(db, 'usernames', handle)))
          );

          staleSnaps.forEach((staleSnap, idx) => {
            if (!staleSnap.exists()) return;
            const staleData = staleSnap.data() || {};
            const staleEmail = normalizeEmail(staleData.email);
            const ownedByUser =
              staleData.uid === uid || (isVerified && cleanEmail && staleEmail === cleanEmail);
            if (ownedByUser) {
              transaction.delete(doc(db, 'usernames', staleHandles[idx]));
            }
          });

          transaction.set(targetRef, {
            username: cleanUsername,
            uid,
            email: cleanEmail,
            source,
            updatedAt: syncTimestamp
          });
        });
      } catch (err) {
        if (err?.message?.includes('already taken')) {
          throw err;
        }
        console.warn('Atomic username reservation skipped or restricted:', err);
      }
    },
    []
  );

  // Propagate unified identity (username, displayName, profile extras) across Firestore and subdomain cookie
  const syncUsernameAcrossSubsidiaries = useCallback(
    async ({
      uid,
      email,
      username,
      displayName,
      photoURL = '',
      tradingStyle = DEFAULT_TRADING_STYLE,
      preferredPair = DEFAULT_PREFERRED_PAIR,
      bio = DEFAULT_BIO,
      staleUsernames = [],
      source = 'jtg-ecosystem',
      isVerified = true,
      skipAtomicReserve = false
    }) => {
      const cleanUsername = normalizeUsername(username);
      const cleanEmail = normalizeEmail(email);
      if (!cleanUsername) return;

      setCachedUsername(uid, cleanUsername, cleanEmail);
      setCrossSubdomainIdentityCookie(cleanUsername);

      const syncTimestamp = new Date().toISOString();
      const staleSet = new Set(
        staleUsernames.map((u) => normalizeUsername(u)).filter((u) => u && u !== cleanUsername)
      );

      if (!skipAtomicReserve && uid) {
        await reserveUsernameAtomically({
          uid,
          email: cleanEmail,
          username: cleanUsername,
          staleUsernames: Array.from(staleSet),
          source,
          isVerified
        });
      }

      if (cleanEmail && isVerified) {
        try {
          await setDoc(
            doc(db, 'email_usernames', cleanEmail),
            {
              email: cleanEmail,
              username: cleanUsername,
              displayName: displayName || cleanUsername,
              photoURL: photoURL || '',
              tradingStyle: tradingStyle || DEFAULT_TRADING_STYLE,
              preferredPair: preferredPair || DEFAULT_PREFERRED_PAIR,
              bio: bio ?? DEFAULT_BIO,
              uid: uid || '',
              verified: true,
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
              const shouldUpdateDisplay =
                !docData.displayName ||
                (existingHandle && docData.displayName.toLowerCase() === existingHandle);
              return updateDoc(docSnap.ref, {
                username: cleanUsername,
                displayName: shouldUpdateDisplay ? displayName || cleanUsername : docData.displayName,
                photoURL: photoURL || docData.photoURL || '',
                tradingStyle: tradingStyle || docData.tradingStyle || DEFAULT_TRADING_STYLE,
                preferredPair: preferredPair || docData.preferredPair || DEFAULT_PREFERRED_PAIR,
                bio: bio ?? docData.bio ?? DEFAULT_BIO,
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

        await Promise.all(
          Array.from(staleSet).map(async (staleHandle) => {
            try {
              await deleteDoc(doc(db, 'usernames', staleHandle));
            } catch (err) {
              console.warn(`Could not delete stale username "${staleHandle}":`, err);
            }
          })
        );
      }
    },
    [reserveUsernameAtomically]
  );

  // Fetch and reconcile unified profile across JTG Ecosystem, JTG Journal, and JTG Themes by verified email
  const fetchUserData = useCallback(
    async (firebaseUser) => {
      if (!firebaseUser) {
        setUserData(null);
        setShowUsernameModal(false);
        return null;
      }

      const cleanEmail = normalizeEmail(firebaseUser.email);
      const isVerified = !isPasswordAccountUnverified(firebaseUser);
      const cached = getCachedUsername(firebaseUser.uid, cleanEmail);
      const cachedExtras = getCachedProfileExtras(firebaseUser.uid);

      let primaryUserData = null;
      try {
        const userDocSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
        if (userDocSnap.exists()) {
          primaryUserData = userDocSnap.data();
        }
      } catch (err) {
        console.warn('Firestore user lookup restricted or permission denied; using local/auth profile fallback.', err);
      }

      // Hold off cross-account email reconciliation until email ownership is verified
      if (!isVerified) {
        const unverifiedHandle = normalizeUsername(primaryUserData?.username || cached);
        if (unverifiedHandle) {
          const pendingData = {
            ...(primaryUserData || {}),
            uid: firebaseUser.uid,
            email: cleanEmail || firebaseUser.email || '',
            username: unverifiedHandle,
            displayName: primaryUserData?.displayName || firebaseUser.displayName || unverifiedHandle,
            photoURL: primaryUserData?.photoURL || firebaseUser.photoURL || '',
            tradingStyle: primaryUserData?.tradingStyle || cachedExtras.tradingStyle || DEFAULT_TRADING_STYLE,
            preferredPair: primaryUserData?.preferredPair || cachedExtras.preferredPair || DEFAULT_PREFERRED_PAIR,
            bio: primaryUserData?.bio ?? cachedExtras.bio ?? DEFAULT_BIO
          };
          setCachedUsername(firebaseUser.uid, unverifiedHandle, cleanEmail);
          setCrossSubdomainIdentityCookie(unverifiedHandle);
          setUserData(pendingData);
          setShowUsernameModal(false);
          return pendingData;
        }
        setUserData(null);
        return null;
      }

      const records = await collectEmailRecords(cleanEmail, firebaseUser.email || '');
      const primaryHandle = normalizeUsername(primaryUserData?.username);

      const ecosystemTaggedUserDoc = records.userDocs.find(
        (entry) =>
          (entry.data?.ecosystemPrimary || entry.data?.source === 'jtg-ecosystem') &&
          normalizeUsername(entry.data?.username)
      );
      // Sort sibling docs oldest -> newest so newest timestamps win in merges and fallback selection
      const sortedOtherDocs = records.userDocs
        .filter((entry) => entry.id !== firebaseUser.uid)
        .map((entry) => entry.data || {})
        .sort(
          (a, b) =>
            (toEpochMs(a.updatedAt) || toEpochMs(a.createdAt)) -
            (toEpochMs(b.updatedAt) || toEpochMs(b.createdAt))
        );
      const otherUserDocsData = sortedOtherDocs;
      const latestOtherWithUsername = [...sortedOtherDocs]
        .reverse()
        .find((data) => normalizeUsername(data?.username));
      const fallbackUserDoc = latestOtherWithUsername ? { data: latestOtherWithUsername } : undefined;
      const emailIndexHandle = normalizeUsername(records.emailDoc?.username);
      const usernameDocHandle = normalizeUsername(records.usernameDocs[0]?.id);

      // Canonical priority: verified user doc -> JTG Ecosystem tagged doc -> email index -> latest subsidiary doc -> cached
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

        const nonHandleDisplayCandidate = (...candidates) =>
          candidates.find(
            (val) =>
              typeof val === 'string' &&
              val.trim() &&
              !conflictingHandles.includes(val.trim().toLowerCase())
          )?.trim() || '';

        const resolvedDisplayName =
          nonHandleDisplayCandidate(
            primaryUserData?.displayName,
            ecosystemTaggedUserDoc?.data?.displayName,
            records.emailDoc?.displayName,
            fallbackUserDoc?.data?.displayName,
            firebaseUser.displayName
          ) || dominantUsername;

        const allMatchedDocs = [
          primaryUserData,
          ecosystemTaggedUserDoc?.data,
          records.emailDoc,
          ...otherUserDocsData
        ].filter(Boolean);

        const resolvedPhotoURL = pickFirstNonEmpty(
          primaryUserData?.photoURL,
          ecosystemTaggedUserDoc?.data?.photoURL,
          records.emailDoc?.photoURL,
          ...otherUserDocsData.map((d) => d.photoURL),
          firebaseUser.photoURL
        );

        const resolvedTradingStyle =
          pickFirstNonEmpty(
            primaryUserData?.tradingStyle,
            ecosystemTaggedUserDoc?.data?.tradingStyle,
            records.emailDoc?.tradingStyle,
            ...otherUserDocsData.map((d) => d.tradingStyle),
            cachedExtras.tradingStyle
          ) || DEFAULT_TRADING_STYLE;

        const resolvedPreferredPair =
          pickFirstNonEmpty(
            primaryUserData?.preferredPair,
            ecosystemTaggedUserDoc?.data?.preferredPair,
            records.emailDoc?.preferredPair,
            ...otherUserDocsData.map((d) => d.preferredPair),
            cachedExtras.preferredPair
          ) || DEFAULT_PREFERRED_PAIR;

        const resolvedBio =
          pickFirstNonEmpty(
            primaryUserData?.bio,
            ecosystemTaggedUserDoc?.data?.bio,
            records.emailDoc?.bio,
            ...otherUserDocsData.map((d) => d.bio),
            cachedExtras.bio
          ) || DEFAULT_BIO;

        const reversedDocsForBucketMerge = [...otherUserDocsData, primaryUserData].filter(Boolean);

        const reconciledData = {
          ...(fallbackUserDoc?.data || {}),
          ...(primaryUserData || {}),
          uid: firebaseUser.uid,
          email: cleanEmail || firebaseUser.email || '',
          username: dominantUsername,
          displayName: resolvedDisplayName,
          photoURL: resolvedPhotoURL,
          tradingStyle: resolvedTradingStyle,
          preferredPair: resolvedPreferredPair,
          bio: resolvedBio,
          journal: mergeToolBuckets(reversedDocsForBucketMerge, 'journal'),
          education: mergeToolBuckets(reversedDocsForBucketMerge, 'education'),
          themes: mergeToolBuckets(reversedDocsForBucketMerge, 'themes'),
          advisory: mergeToolBuckets(reversedDocsForBucketMerge, 'advisory'),
          ecosystemPrimary: true,
          source: 'jtg-ecosystem',
          updatedAt: primaryUserData?.updatedAt || new Date().toISOString()
        };

        setCachedProfileExtras(firebaseUser.uid, {
          tradingStyle: resolvedTradingStyle,
          preferredPair: resolvedPreferredPair,
          bio: resolvedBio
        });

        const hasUnmergedDocs =
          otherUserDocsData.length > 0 &&
          (!primaryUserData ||
            !primaryUserData.tradingStyle ||
            !primaryUserData.preferredPair ||
            allMatchedDocs.some((d) => normalizeUsername(d.username) !== dominantUsername));

        const needsSync =
          conflictingHandles.length > 0 ||
          hasUnmergedDocs ||
          !primaryHandle ||
          emailIndexHandle !== dominantUsername ||
          records.emailDoc?.displayName !== resolvedDisplayName ||
          records.usernameDocs.every((entry) => entry.id !== dominantUsername);

        if (needsSync) {
          try {
            await syncUsernameAcrossSubsidiaries({
              uid: firebaseUser.uid,
              email: cleanEmail,
              username: dominantUsername,
              displayName: resolvedDisplayName,
              photoURL: resolvedPhotoURL,
              tradingStyle: resolvedTradingStyle,
              preferredPair: resolvedPreferredPair,
              bio: resolvedBio,
              staleUsernames: conflictingHandles,
              source: 'jtg-ecosystem',
              isVerified: true
            });
          } catch (syncErr) {
            if (syncErr?.message?.includes('already taken')) {
              // Another user already reserved this legacy handle: preserve all merged profile/tool data
              // and prompt this user to choose a new unique username without losing their account info.
              const profileWithoutHandle = {
                ...reconciledData,
                username: ''
              };
              try {
                await setDoc(doc(db, 'users', firebaseUser.uid), profileWithoutHandle, { merge: true });
              } catch (persistErr) {
                console.warn('Could not save merged profile during handle collision:', persistErr);
              }
              setUserData(profileWithoutHandle);
              const altSuggestion = `${dominantUsername.slice(0, 15)}_jtg`;
              setSuggestedUsername(altSuggestion);
              setShowUsernameModal(true);
              return profileWithoutHandle;
            }
            throw syncErr;
          }

          try {
            await setDoc(doc(db, 'users', firebaseUser.uid), reconciledData, { merge: true });
          } catch (err) {
            console.warn('Could not persist reconciled dominant username to user doc:', err);
          }
        } else {
          setCachedUsername(firebaseUser.uid, dominantUsername, cleanEmail);
          setCrossSubdomainIdentityCookie(dominantUsername);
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
    setEmailVerified(false);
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
        setEmailVerified(!isPasswordAccountUnverified(currentUser));
        try {
          await fetchUserData(currentUser);
        } catch (err) {
          console.error('Error in onAuthStateChanged profile lookup:', err);
        }
      } else {
        setUser(null);
        setUserData(null);
        setEmailVerified(false);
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
          setCrossSubdomainIdentityCookie(nextHandle);
          setShowUsernameModal(false);
        }
      },
      (err) => {
        console.warn('Realtime user profile listener skipped or restricted:', err);
      }
    );

    let unsubscribeEmail = () => {};
    if (cleanEmail && !isPasswordAccountUnverified(user)) {
      const emailDocRef = doc(db, 'email_usernames', cleanEmail);
      unsubscribeEmail = onSnapshot(
        emailDocRef,
        async (docSnap) => {
          if (!docSnap.exists()) return;
          const indexData = docSnap.data();
          const indexHandle = normalizeUsername(indexData?.username);
          const localHandle = normalizeUsername(userData?.username || getCachedUsername(user.uid, cleanEmail));
          if (!indexHandle || !localHandle) return;

          const profileDiffers =
            indexHandle !== localHandle ||
            (indexData?.displayName && indexData.displayName !== userData?.displayName) ||
            (indexData?.tradingStyle && indexData.tradingStyle !== userData?.tradingStyle) ||
            (indexData?.preferredPair && indexData.preferredPair !== userData?.preferredPair) ||
            (typeof indexData?.bio === 'string' && indexData.bio !== userData?.bio);

          if (!profileDiffers) return;

          const indexUpdatedMs = indexData?.updatedAt ? Date.parse(indexData.updatedAt) : 0;
          const localUpdatedMs = userData?.updatedAt ? Date.parse(userData.updatedAt) : 0;

          // If a subsidiary explicitly updated the profile more recently, adopt & sync it;
          // otherwise JTG Ecosystem remains dominant and reconciles all copies.
          if (indexData?.source !== 'jtg-ecosystem' && indexUpdatedMs > localUpdatedMs) {
            const nextDisplayName = indexData.displayName || indexHandle;
            const nextStyle = indexData.tradingStyle || userData?.tradingStyle || DEFAULT_TRADING_STYLE;
            const nextPair = indexData.preferredPair || userData?.preferredPair || DEFAULT_PREFERRED_PAIR;
            const nextBio = indexData.bio ?? userData?.bio ?? DEFAULT_BIO;
            const nextPhoto = indexData.photoURL || userData?.photoURL || '';
            try {
              await setDoc(
                userDocRef,
                {
                  username: indexHandle,
                  displayName: nextDisplayName,
                  photoURL: nextPhoto,
                  tradingStyle: nextStyle,
                  preferredPair: nextPair,
                  bio: nextBio,
                  updatedAt: indexData.updatedAt
                },
                { merge: true }
              );
            } catch (err) {
              console.warn('Could not sync subsidiary profile update to user doc:', err);
            }
            await syncUsernameAcrossSubsidiaries({
              uid: user.uid,
              email: cleanEmail,
              username: indexHandle,
              displayName: nextDisplayName,
              photoURL: nextPhoto,
              tradingStyle: nextStyle,
              preferredPair: nextPair,
              bio: nextBio,
              staleUsernames: indexHandle !== localHandle ? [localHandle] : [],
              source: indexData.source || 'subsidiary',
              isVerified: true
            });
          } else {
            await syncUsernameAcrossSubsidiaries({
              uid: user.uid,
              email: cleanEmail,
              username: localHandle,
              displayName: userData?.displayName || localHandle,
              photoURL: userData?.photoURL || user?.photoURL || '',
              tradingStyle: userData?.tradingStyle || DEFAULT_TRADING_STYLE,
              preferredPair: userData?.preferredPair || DEFAULT_PREFERRED_PAIR,
              bio: userData?.bio ?? DEFAULT_BIO,
              staleUsernames: indexHandle !== localHandle ? [indexHandle] : [],
              source: 'jtg-ecosystem',
              isVerified: true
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
  }, [user, userData?.email, userData?.username, userData?.displayName, userData?.photoURL, userData?.tradingStyle, userData?.preferredPair, userData?.bio, userData?.updatedAt, syncUsernameAcrossSubsidiaries]);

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
      setEmailVerified(!isPasswordAccountUnverified(result.user));
      const profile = await fetchUserData(result.user);
      return { user: result.user, profile };
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // Email & Password Sign Up with existing email check, atomic handle lock, and verification email
  const signUpWithEmail = async (email, password, desiredUsername) => {
    setLoading(true);
    try {
      const cleanEmail = normalizeEmail(email);
      let cleanUsername = normalizeUsername(desiredUsername);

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

      // Reserve the desired username atomically for this new UID
      await reserveUsernameAtomically({
        uid: newUser.uid,
        email: cleanEmail,
        username: cleanUsername,
        source: 'jtg-ecosystem',
        isVerified: false
      });

      try {
        await updateProfile(newUser, { displayName: cleanUsername });
      } catch (e) {
        console.warn('Could not update profile display name:', e);
      }

      const newUserData = {
        uid: newUser.uid,
        email: cleanEmail,
        displayName: cleanUsername,
        photoURL: '',
        username: cleanUsername,
        tradingStyle: DEFAULT_TRADING_STYLE,
        preferredPair: DEFAULT_PREFERRED_PAIR,
        bio: DEFAULT_BIO,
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
        await setDoc(userDocRef, newUserData, { merge: true });
      } catch (firestoreErr) {
        console.warn('Firestore write restricted or permission denied; cached profile locally.', firestoreErr);
      }

      // Reserve local handle immediately; cross-doc email index sync runs once email is verified
      await syncUsernameAcrossSubsidiaries({
        uid: newUser.uid,
        email: cleanEmail,
        username: cleanUsername,
        displayName: cleanUsername,
        source: 'jtg-ecosystem',
        isVerified: false,
        skipAtomicReserve: true
      });

      try {
        await sendEmailVerification(newUser);
      } catch (verifErr) {
        console.warn('Failed to dispatch email verification link:', verifErr);
      }

      setUser(newUser);
      setUserData(newUserData);
      setEmailVerified(!isPasswordAccountUnverified(newUser));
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
      setEmailVerified(!isPasswordAccountUnverified(userCredential.user));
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

  // Reload user to check emailVerified status and trigger full cross-platform email reconciliation
  const checkEmailVerified = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      const refreshed = auth.currentUser;
      setUser(refreshed);
      const verified = !isPasswordAccountUnverified(refreshed);
      setEmailVerified(verified);
      if (verified) {
        await fetchUserData(refreshed);
      }
      return refreshed.emailVerified;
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
      setEmailVerified(false);
      setShowUsernameModal(false);
    } catch (error) {
      console.error('Logout Error:', error);
      throw error;
    }
  };

  // Claim and atomically reserve a unique username
  const claimUsername = async (chosenUsername) => {
    if (!user) {
      throw new Error('You must be signed in to claim a username.');
    }

    const cleanUsername = normalizeUsername(chosenUsername);
    const cleanEmail = normalizeEmail(user.email);
    const isVerified = !isPasswordAccountUnverified(user);
    await checkUsernameAvailable(cleanUsername);

    await reserveUsernameAtomically({
      uid: user.uid,
      email: cleanEmail,
      username: cleanUsername,
      source: 'jtg-ecosystem',
      isVerified
    });

    const preservedDisplayName =
      userData?.displayName && userData.displayName.trim()
        ? userData.displayName.trim()
        : cleanUsername;
    const preservedTradingStyle = userData?.tradingStyle || DEFAULT_TRADING_STYLE;
    const preservedPreferredPair = userData?.preferredPair || DEFAULT_PREFERRED_PAIR;
    const preservedBio = userData?.bio ?? DEFAULT_BIO;
    const preservedPhotoURL = userData?.photoURL || user.photoURL || '';

    try {
      await updateProfile(user, { displayName: preservedDisplayName });
    } catch (e) {
      console.warn('Could not update display name:', e);
    }

    const newUserData = {
      ...(userData || {}),
      uid: user.uid,
      email: cleanEmail,
      displayName: preservedDisplayName,
      photoURL: preservedPhotoURL,
      username: cleanUsername,
      tradingStyle: preservedTradingStyle,
      preferredPair: preservedPreferredPair,
      bio: preservedBio,
      ecosystemPrimary: true,
      source: 'jtg-ecosystem',
      createdAt: userData?.createdAt || serverTimestamp(),
      updatedAt: new Date().toISOString(),
      journal: userData?.journal || {},
      education: userData?.education || {},
      themes: userData?.themes || {},
      advisory: userData?.advisory || {}
    };

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await setDoc(userDocRef, newUserData, { merge: true });
    } catch (firestoreErr) {
      console.warn('Firestore setDoc restricted or permission denied; cached profile locally.', firestoreErr);
    }

    await syncUsernameAcrossSubsidiaries({
      uid: user.uid,
      email: cleanEmail,
      username: cleanUsername,
      displayName: preservedDisplayName,
      photoURL: preservedPhotoURL,
      tradingStyle: preservedTradingStyle,
      preferredPair: preservedPreferredPair,
      bio: preservedBio,
      source: 'jtg-ecosystem',
      isVerified,
      skipAtomicReserve: true
    });

    setUserData(newUserData);
    setShowUsernameModal(false);
    return newUserData;
  };

  // Update Profile & Atomically Change Username with Uniqueness & Release of Old Handle
  const updateUserProfile = async (newDisplayName, newDesiredUsername, profileExtras = {}) => {
    if (!user) {
      throw new Error('You must be signed in to update your profile.');
    }

    const cleanEmail = normalizeEmail(user.email);
    const isVerified = !isPasswordAccountUnverified(user);
    const currentUsername = userData?.username || getCachedUsername(user.uid, cleanEmail) || '';
    const cleanNewUsername = normalizeUsername(newDesiredUsername);

    const finalUsername = cleanNewUsername || currentUsername;
    if (finalUsername) {
      await reserveUsernameAtomically({
        uid: user.uid,
        email: cleanEmail,
        username: finalUsername,
        staleUsernames: currentUsername && currentUsername !== finalUsername ? [currentUsername] : [],
        source: 'jtg-ecosystem',
        isVerified
      });
    }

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

    const nextTradingStyle = profileExtras.tradingStyle ?? userData?.tradingStyle ?? DEFAULT_TRADING_STYLE;
    const nextPreferredPair = profileExtras.preferredPair ?? userData?.preferredPair ?? DEFAULT_PREFERRED_PAIR;
    const nextBio = profileExtras.bio ?? userData?.bio ?? DEFAULT_BIO;
    const nextPhotoURL = userData?.photoURL || user?.photoURL || '';

    setCachedProfileExtras(user.uid, {
      tradingStyle: nextTradingStyle,
      preferredPair: nextPreferredPair,
      bio: nextBio
    });

    const updatedData = {
      ...userData,
      uid: user.uid,
      email: cleanEmail,
      displayName: finalDisplayName,
      username: finalUsername,
      photoURL: nextPhotoURL,
      tradingStyle: nextTradingStyle,
      preferredPair: nextPreferredPair,
      bio: nextBio,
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
      photoURL: nextPhotoURL,
      tradingStyle: nextTradingStyle,
      preferredPair: nextPreferredPair,
      bio: nextBio,
      staleUsernames: currentUsername && currentUsername !== finalUsername ? [currentUsername] : [],
      source: 'jtg-ecosystem',
      isVerified,
      skipAtomicReserve: true
    });

    setUserData(updatedData);
    return updatedData;
  };

  // Permanently delete account, handle reservation, and local cache
  const deleteAccount = async () => {
    const currentUser = auth.currentUser || user;
    if (!currentUser) {
      throw new Error('You must be signed in to delete your account.');
    }

    const cleanEmail = normalizeEmail(currentUser.email);
    const currentHandle = normalizeUsername(
      userData?.username || getCachedUsername(currentUser.uid, cleanEmail)
    );

    // Delete Firebase Auth account first so recent-login requirement rejects before wiping data
    await deleteUser(currentUser);

    try {
      await deleteDoc(doc(db, 'users', currentUser.uid));
    } catch (err) {
      console.warn('Could not delete Firestore user doc:', err);
    }

    if (currentHandle) {
      try {
        await deleteDoc(doc(db, 'usernames', currentHandle));
      } catch (err) {
        console.warn('Could not delete Firestore username reservation:', err);
      }
    }

    if (cleanEmail) {
      try {
        await deleteDoc(doc(db, 'email_usernames', cleanEmail));
      } catch (err) {
        console.warn('Could not delete email username index:', err);
      }
    }

    try {
      localStorage.removeItem(`jtg_username_${currentUser.uid}`);
      localStorage.removeItem(`jtg_profile_extras_${currentUser.uid}`);
      if (cleanEmail) {
        localStorage.removeItem(`jtg_username_email_${cleanEmail}`);
      }
    } catch {
      // Ignore storage errors
    }

    clearSessionTimestamps();
    clearCrossSubdomainIdentityCookie();
    setSessionExpired(false);
    setUser(null);
    setUserData(null);
    setEmailVerified(false);
    setShowUsernameModal(false);
  };

  const value = {
    user,
    userData,
    emailVerified,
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
    deleteAccount,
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
