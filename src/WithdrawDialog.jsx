import { useState } from 'react';
import { ActionDialog } from './ActionDialog.jsx';
import { applicationTypes } from './applicationConfig.js';

export function WithdrawDialog({ record, onClose, onConfirm }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function confirm() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await onConfirm(record);
      onClose();
    } catch (failure) {
      setError(failure?.message || '撤回失败，请重试。');
      setPending(false);
    }
  }
  return <ActionDialog title="确认撤回申请" variant="gpma-withdraw-dialog" onClose={() => !pending && onClose()}>
    <div className="gpma-withdraw-message">
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10.7 4.8a1.5 1.5 0 0 1 2.6 0l7.8 13.5a1.5 1.5 0 0 1-1.3 2.2H4.2a1.5 1.5 0 0 1-1.3-2.2z"
          fill="var(--site-danger-bg)" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M12 9v4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="12" cy="16.5" r="1" fill="currentColor" />
      </svg>
      <div>
        <p>确定要撤回编号为 <strong>{record.number || '—'}</strong> 的「{applicationTypes[record.type]?.title || record.type}」吗？</p>
        <p className="gpma-withdraw-hint">撤回后该申请将中止审核，您可修改表单或重新发起申报。</p>
      </div>
    </div>
    {error && <p className="application-error" role="alert">{error}</p>}
    <div className="award-login-dialog-actions">
      <button type="button" className="member-secondary" disabled={pending} onClick={onClose}>取消</button>
      <button type="button" className="member-primary" disabled={pending} onClick={confirm}>{pending ? '正在撤回…' : '确认撤回'}</button>
    </div>
  </ActionDialog>;
}
