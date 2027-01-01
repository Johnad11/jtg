/**
 * Translates Firebase Auth and account error objects into plain-language,
 * actionable user messages without exposing raw developer error codes.
 */
export function formatAuthError(err, fallback = 'Something went wrong. Please try again.') {
  const code = err?.code || '';
  const raw = err?.message || '';
  const combined = `${code} ${raw}`.toLowerCase();

  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return 'Incorrect email or password. Double-check your details or reset your password below.';
  }

  if (combined.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Sign In to access it.';
  }

  if (combined.includes('auth/invalid-email')) {
    return 'Please enter a valid email address (for example, name@domain.com).';
  }

  if (combined.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }

  if (combined.includes('auth/too-many-requests')) {
    return 'Too many attempts in a short time. Wait a few minutes before trying again.';
  }

  if (combined.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in was closed before finishing. Click Continue with Google to try again.';
  }

  if (combined.includes('auth/cancelled-popup-request')) {
    return 'Another sign-in window was already open. Finish or close it and try again.';
  }

  if (combined.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in window. Allow pop-ups for this site and try again.';
  }

  if (combined.includes('auth/network-request-failed')) {
    return 'Network connection interrupted. Check your internet connection and try again.';
  }

  if (combined.includes('auth/requires-recent-login')) {
    return 'For your security, sign out and sign back in before making this account change.';
  }

  if (combined.includes('auth/user-disabled')) {
    return 'This account has been disabled. Reach out to JTG Support for help.';
  }

  if (raw && !raw.startsWith('Firebase:') && !raw.includes('auth/')) {
    return raw;
  }

  return fallback;
}
