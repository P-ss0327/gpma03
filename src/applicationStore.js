import { createRecordId } from './recordId.js';
import { validateApplication } from './applicationConfig.js';

let databasePromise;
function database() {
  if (!databasePromise) databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('gpma-application-prototype', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('applications', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => { databasePromise = null; reject(request.error); };
  });
  return databasePromise;
}

export async function listApplications(owner, { includeDrafts = false } = {}) {
  const connection = await database();
  return new Promise((resolve, reject) => {
    const request = connection.transaction('applications').objectStore('applications').getAll();
    request.onsuccess = () => resolve(request.result.filter(record => record.owner === owner && (['submitted', 'withdrawn'].includes(record.status) || (includeDrafts && record.type === 'science' && record.status === 'draft' && record.draftVersion === 1))).sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)));
    request.onerror = () => reject(request.error);
  });
}

export async function readApplication(id, owner, options) {
  return (await listApplications(owner, options)).find(record => record.id === id) || null;
}

export async function submitApplication(record, owner) {
  if (!owner || record.owner !== owner) throw new Error('请登录后操作自己的申请。');
  if (Object.keys(validateApplication(record.type, record.values, record.attachments, 3)).length) throw new Error('请完善必填信息与材料后提交。');
  const connection = await database();
  return new Promise((resolve, reject) => {
    const transaction = connection.transaction('applications', 'readwrite');
    const store = transaction.objectStore('applications');
    let saved;
    let failure;
    const request = store.get(record.id);
    request.onsuccess = () => {
      if (request.result && request.result.owner !== owner) { failure = new Error('无权操作此申请。'); transaction.abort(); return; }
      if (['submitted', 'withdrawn'].includes(request.result?.status)) { saved = request.result; return; }
      const existing = store.getAll();
      existing.onsuccess = () => {
        if (!(owner === 'member' && record.type === 'science') && existing.result.some(item => item.owner === owner && item.type === record.type && item.id !== record.id && item.status === 'submitted')) {
          failure = new Error('同一类型已有未结案的申请，不能重复提交。请先在「我的申请」查看进度。');
          transaction.abort(); return;
        }
        const now = new Date().toISOString();
        saved = { ...record, owner, submissionChannel: 'online', status: 'submitted', updatedAt: now, createdAt: request.result?.createdAt || now, submittedAt: now, number: `DEMO-${now.slice(0, 10).replaceAll('-', '')}-${record.id.replaceAll('-', '').slice(0, 8).toUpperCase()}` };
        store.put(saved);
      };
    };
    transaction.oncomplete = () => resolve(saved);
    transaction.onerror = () => reject(transaction.error || new Error('提交失败，请重试。'));
    transaction.onabort = () => reject(failure || transaction.error || new Error('提交失败，请重试。'));
  });
}

export async function saveApplicationDraft(record, owner) {
  if (!owner || record.owner !== owner || record.type !== 'science') throw new Error('无法保存此申请草稿。');
  const connection = await database();
  return new Promise((resolve, reject) => {
    const transaction = connection.transaction('applications', 'readwrite');
    const store = transaction.objectStore('applications');
    let saved, failure;
    const request = store.get(record.id);
    request.onsuccess = () => {
      const previous = request.result;
      if (previous && (previous.owner !== owner || previous.status !== 'draft' || previous.type !== 'science')) {
        failure = new Error('此申请已提交或无法编辑。'); transaction.abort(); return;
      }
      const now = new Date().toISOString();
      saved = { ...record, status: 'draft', draftVersion: 1, createdAt: previous?.createdAt || now, updatedAt: now };
      store.put(saved);
    };
    transaction.oncomplete = () => resolve(saved);
    transaction.onerror = () => reject(transaction.error || new Error('保存失败，请重试。'));
    transaction.onabort = () => reject(failure || transaction.error || new Error('保存失败，请重试。'));
  });
}

export function newApplication(type, member) {
  const profile = member.profile || {};
  const unit = profile.unit || member.unit || '';
  const values = { unit, phone: profile.phone || '', email: profile.email || '' };
  if (type === 'science') {
    Object.assign(values, { memberUnit: unit, position: profile.position || '', birthMonth: profile.birthMonth || '' });
  } else {
    values.contact = profile.realName || '';
    if (type === 'expert') values.expertName = profile.realName || '';
  }
  return { id: createRecordId(), type, applicantIdentity: 'personal', owner: member.name, values, attachments: [] };
}

export async function withdrawApplication(id, owner) {
  const connection = await database();
  return new Promise((resolve, reject) => {
    const transaction = connection.transaction('applications', 'readwrite');
    const store = transaction.objectStore('applications');
    let record;
    const request = store.get(id);
    request.onsuccess = () => {
      const saved = request.result;
      if (!owner || saved?.owner !== owner || !['submitted', 'withdrawn'].includes(saved.status)) {
        transaction.abort();
        return;
      }
      record = saved.status === 'withdrawn' ? saved : { ...saved, status: 'withdrawn', updatedAt: new Date().toISOString() };
      store.put(record);
    };
    transaction.oncomplete = () => resolve(record);
    transaction.onabort = () => reject(new Error('无法撤回该申请，请刷新后重试。'));
  });
}
