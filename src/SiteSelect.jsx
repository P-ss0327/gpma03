import { Children, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CaretDown, Check } from '@phosphor-icons/react';

// Shared single-choice select. The trigger retains focus; options use
// aria-activedescendant, so mouse, keyboard and screen readers share one model.
export function SiteSelect({ children, id, value = '', onChange, disabled = false, required, className = '', leadingIcon, readOnly, ...aria }) {
  const generatedId = useId();
  const listId = (id || generatedId) + '-options';
  const options = Children.toArray(children).map(option => ({
    value: String(option.props.value ?? option.props.children),
    label: option.props.children,
    disabled: Boolean(option.props.disabled),
  }));
  const selected = options.findIndex(option => option.value === String(value));
  const available = options.map((option, index) => option.disabled ? -1 : index).filter(index => index >= 0);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [placement, setPlacement] = useState(null);
  const trigger = useRef(null);
  const menu = useRef(null);
  const search = useRef({ text: '', time: 0 });

  function start(index = selected >= 0 && !options[selected].disabled ? selected : available[0]) {
    if (disabled || readOnly || !available.length) return;
    search.current = { text: '', time: 0 };
    setActive(index ?? -1);
    setOpen(true);
  }
  function choose(index) {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange?.({ target: { value: option.value }, currentTarget: { value: option.value } });
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function move(direction) {
    if (!available.length) return;
    setActive(previous => available[Math.max(0, Math.min(available.length - 1, available.indexOf(previous) + direction))]);
  }
  function keys(event) {
    if (event.key === 'Tab') { setOpen(false); return; }
    if (event.key === 'Escape' && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); return; }
    if (disabled || readOnly) return;
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        if (!open) start(event.key === 'ArrowUp' && selected < 0 ? available.at(-1) : undefined);
        else move(event.key === 'ArrowDown' ? 1 : -1);
      } else if (event.key === 'Home' || event.key === 'End') {
        const index = event.key === 'Home' ? available[0] : available.at(-1);
        if (open) setActive(index); else start(index);
      } else if (open) choose(active); else start();
      return;
    }
    if (!event.ctrlKey && !event.altKey && !event.metaKey && event.key.length === 1) {
      const now = Date.now();
      const text = (now - search.current.time < 700 ? search.current.text : '') + event.key.toLocaleLowerCase();
      const index = available.find(i => String(options[i].label).toLocaleLowerCase().startsWith(text));
      if (index !== undefined) {
        event.preventDefault();
        if (!open) start(index); else setActive(index);
      }
      search.current = { text, time: now };
    }
  }

  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const place = () => {
      const rect = trigger.current.getBoundingClientRect();
      const width = Math.min(rect.width, window.innerWidth - 16);
      const below = window.innerHeight - rect.bottom - 8;
      const above = rect.top - 8;
      const upward = below < Math.min(240, options.length * 34 + 8) && above > below;
      const maxHeight = Math.max(60, Math.min(280, upward ? above - 4 : below - 4));
      setPlacement({ left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)), width, maxHeight, ...(upward ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }) });
    };
    place();
    function outside(event) {
      if (!trigger.current?.contains(event.target) && !menu.current?.contains(event.target)) setOpen(false);
    }
    function scroll(event) {
      if (!menu.current?.contains(event.target)) place();
    }
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', scroll, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', scroll, true);
    };
  }, [open, options.length]);

  useEffect(() => {
    if (!open || active < 0 || !menu.current) return;
    const item = menu.current.querySelector('[data-option-index="' + active + '"]');
    if (!item) return;
    const list = menu.current, rect = item.getBoundingClientRect(), bounds = list.getBoundingClientRect();
    if (rect.top < bounds.top) list.scrollTop -= bounds.top - rect.top;
    else if (rect.bottom > bounds.bottom) list.scrollTop += rect.bottom - bounds.bottom;
  }, [open, active, placement]);

  useEffect(() => { if (disabled || readOnly) setOpen(false); }, [disabled, readOnly]);
  return <>
    <button {...aria} id={id} ref={trigger} type="button" role="combobox" className={'gpma-select ' + className} disabled={disabled || readOnly} aria-required={required || undefined}
      aria-expanded={open} aria-haspopup="listbox" aria-controls={open ? listId : undefined} aria-activedescendant={open && active >= 0 ? listId + '-' + active : undefined}
      data-value={value} onClick={event => { event.preventDefault(); open ? setOpen(false) : start(); }} onKeyDown={keys}
      onBlur={event => { if (!menu.current?.contains(event.relatedTarget)) setOpen(false); }}>
      {leadingIcon && <span className="gpma-select-leading">{leadingIcon}</span>}
      <span className={'gpma-select-value' + (String(value) === '' ? ' is-placeholder' : '')}>{options[selected]?.label ?? '请选择'}</span>
      <CaretDown aria-hidden="true" size={14} weight="regular" className="gpma-select-caret" />
    </button>
    {open && placement && createPortal(
      <div ref={menu} id={listId} className="gpma-select-menu" role="listbox" aria-label={aria['aria-label'] || '选择选项'} style={placement}
        onPointerDown={event => event.preventDefault()} onClick={event => event.stopPropagation()}>
        {options.map((option, index) => <div key={index} id={listId + '-' + index} data-option-index={index} role="option"
          aria-selected={index === selected} aria-disabled={option.disabled || undefined}
          className={'gpma-select-option' + (active === index ? ' is-highlighted' : '')}
          onPointerMove={() => { if (!option.disabled) setActive(index); }} onClick={() => choose(index)}>
          <span>{option.label}</span>{index === selected && <Check size={14} weight="bold" aria-hidden="true" />}
        </div>)}
      </div>, document.body)}
  </>;
}
