import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeAnnouncement, announcementStorageKey, shouldShowAnnouncement } from '../src/siteAnnouncement.js';

const origin = 'https://gpma.example';
const content = { id: 'important', revision: '1', enabled: true, title: '重要公告', body: '正文\n\n第二段', imageUrl: '/image.jpg', linkUrl: '/?page=application-catalog', linkText: '前往办理' };

test('the four editable content fields work and image/link are optional', () => {
  const notice = normalizeAnnouncement(content, origin);
  assert.equal(notice.title, content.title);
  assert.equal(notice.body, content.body);
  assert.equal(notice.imageUrl, `${origin}/image.jpg`);
  assert.equal(notice.linkUrl, `${origin}/?page=application-catalog`);
  const textOnly = normalizeAnnouncement({ ...content, imageUrl: '', linkUrl: '' }, origin);
  assert.equal(textOnly.imageUrl, '');
  assert.equal(textOnly.linkText, '');
  assert.equal(normalizeAnnouncement({ ...content, enabled: false }, origin), null);
  assert.equal(normalizeAnnouncement({ ...content, title: ' ' }, origin), null);
});
test('closing suppresses the same announcement across pages, but a new revision can appear', () => {
  const notice = normalizeAnnouncement(content, origin);
  const values = new Map();
  const storage = { getItem: key => values.get(key) };
  assert.equal(shouldShowAnnouncement(notice, storage), true);
  values.set(announcementStorageKey(notice), '1');
  assert.equal(shouldShowAnnouncement(notice, storage), false);
  assert.equal(shouldShowAnnouncement({ ...notice, revision: '2' }, storage), true);
  assert.equal(shouldShowAnnouncement(notice, storage, true), true);
  assert.equal(shouldShowAnnouncement({ ...notice, frequency: 'page' }, storage), true);
});
test('invalid content URLs are discarded and disabled announcements stay hidden', () => {
  const notice = normalizeAnnouncement({ ...content, imageUrl: 'javascript:alert(1)', linkUrl: 'data:text/html,example' }, origin);
  assert.equal(notice.imageUrl, '');
  assert.equal(notice.linkUrl, '');
  assert.equal(shouldShowAnnouncement(null, null, true), false);
});
test('unavailable session storage does not prevent viewing the announcement', () => {
  const storage = { getItem() { throw new Error('disabled'); } };
  assert.equal(shouldShowAnnouncement(normalizeAnnouncement(content, origin), storage), true);
});

test('deadline reminder appears once on the deadline day in China time', async () => {
  const { acknowledgeAnnouncement, noticeReadKey } = await import('../src/siteAnnouncement.js');
  const notice=normalizeAnnouncement({...content,deadline:'2026-12-12 20:00'},origin);
  const data=new Map();const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  acknowledgeAnnouncement(notice,storage,new Date('2026-12-10T08:00:00Z'));
  assert.equal(data.get(noticeReadKey(notice.id)),'1');
  assert.equal(shouldShowAnnouncement(notice,storage,false,new Date('2026-12-11T08:00:00Z')),false);
  const deadline=new Date('2026-12-11T16:00:00Z');
  assert.equal(shouldShowAnnouncement(notice,storage,false,deadline),true);
  acknowledgeAnnouncement(notice,storage,deadline);
  assert.equal(shouldShowAnnouncement(notice,storage,false,deadline),false);
});

test('popup uses explicit business time rather than maintenance reminder deadline', async () => {
  const {popupPresentation}=await import('../src/siteAnnouncement.js');
  const urgent=normalizeAnnouncement({...content,label:'紧急事项通知',deadline:'2026-12-12 20:00',popupBody:'维护期间暂停服务。',popupTimeLabel:'维护时间',popupTime:'10月23日 22:00–24:00'},origin);
  assert.deepEqual(popupPresentation(urgent),{header:'系统通知',urgent:true,body:'维护期间暂停服务。',time:'10月23日 22:00–24:00',timeLabel:'维护时间'});
  assert.equal(popupPresentation(normalizeAnnouncement(content, origin)).time,'');
  assert.equal(popupPresentation(normalizeAnnouncement({...content,deadline:'2026-12-18 18:00'}, origin)).time,'2026-12-18 18:00');
});
