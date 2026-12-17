export const DEMO_COMPANY = '广州永道科技有限公司';
export const DEMO_EMAIL = 'zhangwei@example.com';
export const PREVIEW_ACCOUNTS_KEY = 'gpma-demo-accounts';
export const PASSWORD_RESET_LOGIN_KEY = 'gpma-password-reset-login';

const statuses = new Map([['member', 'active'], ['user', 'registered'], ['pending', 'pending']]);
const demoProfile = { email: DEMO_EMAIL, realName: '张伟' };

export function previewAccountForEmail(accounts, email, preferredName) {
  const normalized = email.trim().toLowerCase();
  const matches = name => [accounts[name]?.profile?.loginEmail, accounts[name]?.profile?.email]
    .some(value => value?.toLowerCase() === normalized);
  if (preferredName && (matches(preferredName) || (statuses.has(preferredName) && normalized === DEMO_EMAIL))) {
    return preferredName;
  }
  return Object.keys(accounts).find(matches) || (normalized === DEMO_EMAIL ? 'member' : null);
}

export async function digestPreviewPassword(password) {
  if (!globalThis.crypto?.subtle) throw new Error('secure-context-required');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function authenticatePreview(account, password, accounts, digestPassword) {
  const identifier = account.trim();
  const name = Object.hasOwn(accounts, identifier) || statuses.has(identifier)
    ? identifier : previewAccountForEmail(accounts, identifier);
  if (!name) return null;
  const demoStatus = statuses.get(name);
  const registered = Object.hasOwn(accounts, name) ? accounts[name] : null;
  if (registered?.hash) {
    if (await digestPassword(password) !== registered.hash) return null;
  } else if (!demoStatus || password !== 'demo1234') {
    return null;
  }
  return {
    name,
    unit: registered?.unit || DEMO_COMPANY,
    identity: registered?.identity || 'personal',
    profile: registered?.profile || (demoStatus ? demoProfile : {}),
    status: registered?.status || demoStatus || 'registered',
  };
}
