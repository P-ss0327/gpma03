// Frontend content adapter. A future CMS endpoint can return this same JSON structure.
export const ANNOUNCEMENT_CONFIG_URL = '/site-announcement.json';

function safeUrl(value, origin) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, origin);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

export function normalizeAnnouncement(value, origin) {
  if (!value || value.enabled !== true || typeof value.title !== 'string' || !value.title.trim()) return null;
  const linkUrl = safeUrl(value.linkUrl, origin);
  return {
    id: String(value.id || 'site-announcement'),
    revision: String(value.revision || '1'),
    label: typeof value.label === 'string' ? value.label : '重要公告',
    title: value.title.trim(),
    body: typeof value.body === 'string' ? value.body : '',
    popupBody: typeof value.popupBody === 'string' ? value.popupBody : '',
    popupTimeLabel: typeof value.popupTimeLabel === 'string' ? value.popupTimeLabel : '',
    popupTime: typeof value.popupTime === 'string' ? value.popupTime : '',
    imageUrl: safeUrl(value.imageUrl, origin),
    imageAlt: typeof value.imageAlt === 'string' ? value.imageAlt : '',
    linkUrl,
    linkText: linkUrl ? (typeof value.linkText === 'string' && value.linkText.trim() ? value.linkText : '查看详情') : '',
    date: value.date || '', displayUntil: value.displayUntil || '', deadline: value.deadline || '', example: Boolean(value.example), popup: value.popup !== false, state: value.state || '展示中',
    frequency: value.frequency === 'page' ? 'page' : 'session',
  };
}

export const announcementStorageKey = notice => `gpma-announcement-dismissed:${notice.id}:${notice.revision}`;

export function shouldShowAnnouncement(notice, storage, force = false, now = new Date()) {
  if (!notice) return false;
  if (force || notice.frequency === 'page') return true;
  try {
    const value = storage.getItem(announcementStorageKey(notice));
    if (!value) return true;
    const today = announcementDay(now);
    const deadline = String(notice.deadline || '').slice(0,10);
    if (deadline && today === deadline && value !== today) return true;
    return false;
  }
  catch { return true; }
}

export async function loadSiteAnnouncement(signal) {
  const response = await fetch(ANNOUNCEMENT_CONFIG_URL, { cache: 'no-store', signal });
  if (!response.ok) return null;
  return normalizeAnnouncement(await response.json(), location.origin);
}

export async function loadSiteAnnouncements(signal) {
  const response = await fetch(ANNOUNCEMENT_CONFIG_URL, { cache: 'no-store', signal });
  if (!response.ok) return [];
  const data = await response.json();
  return (Array.isArray(data) ? data : [data]).map(item => normalizeAnnouncement(item, location.origin)).filter(Boolean);
}
export const noticeTone = notice => /紧急/.test(notice.label) ? 'is-urgent' : /到期/.test(notice.label) ? 'is-deadline' : 'is-important';
export const noticeBarKey = notice => 'gpma-notice-bar-dismissed:' + notice.id + ':' + notice.revision;

// Use the association's timezone for the one-time deadline-day reminder.
export function announcementDay(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const part = type => parts.find(p=>p.type===type)?.value;
  return part('year')+'-'+part('month')+'-'+part('day');
}
export const noticeReadKey = id => 'gpma-notice-read:' + id;
export function acknowledgeAnnouncement(notice, storage, now = new Date()) {
  storage.setItem(announcementStorageKey(notice), announcementDay(now));
  storage.setItem(noticeReadKey(notice.id), '1');
}

// A notice's business time is independent of its reminder deadline.
export function popupPresentation(notice) {
  const urgent = noticeTone(notice) === 'is-urgent';
  const time = notice.popupTime || (!urgent ? notice.deadline : '') || '';
  return {
    header: urgent ? '系统通知' : notice.label,
    urgent,
    body: notice.popupBody || notice.body,
    time,
    timeLabel: time ? (notice.popupTimeLabel || '截止时间') : '',
  };
}
