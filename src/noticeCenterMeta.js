import { announcementDay } from './siteAnnouncement.js';
// Compare calendar dates in association time, without hard-coded demo countdowns.
export function noticeDeadlineText(deadline, now = new Date()) {
  if (!deadline) return '长期有效';
  const target = /^\d{4}-\d{2}-\d{2}/.exec(String(deadline));
  if (!target) return '长期有效';
  const days = Math.round((Date.parse(target[0]) - Date.parse(announcementDay(now))) / 86400000);
  return days < 0 ? '已截止' : days === 0 ? '今日截止' : '距截止 ' + days + ' 天';
}
