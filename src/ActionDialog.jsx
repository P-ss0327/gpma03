import './applications.css';
import { useEffect, useRef } from 'react';
import { X } from '@phosphor-icons/react';

export function ActionDialog({title,children,onClose,wide=false,variant=""}) {
  const dialog = useRef(null);
  useEffect(()=>{
    const prior=document.activeElement;
    const el=dialog.current;
    el.showModal();
    return ()=>{el.close();prior?.focus?.();};
  },[]);
  return <dialog ref={dialog} className={'award-login-dialog gpma-detail-dialog'+(wide?' wide':'')+' '+variant} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}} aria-label={title}>
    <div className="award-login-dialog-header"><div>{title}</div><button type="button" aria-label="关闭" onClick={onClose}><X size={19}/></button></div>
    <div className="award-login-dialog-content">{children}</div>
  </dialog>;
}

