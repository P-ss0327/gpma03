import test from 'node:test';
import assert from 'node:assert/strict';
import { noticeDeadlineText } from '../src/noticeCenterMeta.js';
test('notice deadlines count Shanghai calendar days and handle long-term/expired notices',()=>{
  const now=new Date('2026-12-10T16:01:00Z');
  assert.equal(noticeDeadlineText('2026-12-12 20:00',now),'距截止 1 天');
  assert.equal(noticeDeadlineText('2026-12-11 18:00',now),'今日截止');
  assert.equal(noticeDeadlineText('2026-12-10',now),'已截止');
  assert.equal(noticeDeadlineText('',now),'长期有效');
});
