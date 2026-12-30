const PARENT_DOMAIN = 'johnadtradersgroup.name.ng';
const COOKIE_MAX_AGE_SECONDS = 24 * 60 * 60; // 24 hours, aligned with session lifetime

export const normalizeEmail = (email) => (email ? email.trim().toLowerCase() : '');

export const normalizeUsername = (username) =>
  (username ? username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') : '');

/**
 * Stores the active username in a parent-domain cookie so sibling subdomains
 * (e.g. jtgjournal.johnadtradersgroup.name.ng, themes.johnadtradersgroup.name.ng)
 * can read the latest handle even before querying Firestore.
 */
export const setCrossSubdomainIdentityCookie = (username, email = '') => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const cleanUsername = normalizeUsername(username);
  if (!cleanUsername) return;

  const isProdDomain =
    window.location.hostname === PARENT_DOMAIN ||
    window.location.hostname.endsWith(`.${PARENT_DOMAIN}`);
  const domainAttr = isProdDomain ? `; domain=.${PARENT_DOMAIN}` : '';
  const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
  const commonAttrs = `; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${domainAttr}${secureAttr}`;

  document.cookie = `jtg_username=${encodeURIComponent(cleanUsername)}${commonAttrs}`;
  if (email) {
    document.cookie = `jtg_email=${encodeURIComponent(normalizeEmail(email))}${commonAttrs}`;
  }
};

export const clearCrossSubdomainIdentityCookie = () => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const isProdDomain =
    window.location.hostname === PARENT_DOMAIN ||
    window.location.hostname.endsWith(`.${PARENT_DOMAIN}`);
  const domainAttr = isProdDomain ? `; domain=.${PARENT_DOMAIN}` : '';
  const expiredAttrs = `; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${domainAttr}`;

  document.cookie = `jtg_username=${expiredAttrs}`;
  document.cookie = `jtg_email=${expiredAttrs}`;
};

/**
 * Appends the signed-in user's username to subsidiary links so each subsidiary
 * receives the latest handle immediately when launched from JTG Ecosystem.
 */
export const buildSubsidiaryUrl = (baseUrl, username) => {
  if (!baseUrl || !baseUrl.startsWith('http')) return baseUrl;
  const cleanUsername = normalizeUsername(username);
  if (!cleanUsername) return baseUrl;

  try {
    const url = new URL(baseUrl);
    url.searchParams.set('jtg_username', cleanUsername);
    return url.toString();
  } catch {
    return baseUrl;
  }
};
