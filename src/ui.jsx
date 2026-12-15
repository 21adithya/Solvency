import { createContext, useContext, useLayoutEffect, useRef } from 'react'
import { X, Check } from 'lucide-react'

export const Study = createContext(null)
export const useStudy = () => useContext(Study)

export function Modal({ title, close, children, full }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  return <dialog ref={ref} onCancel={close} aria-label={title} className={full ? 'full-screen' : ''}
    onClick={event => { if (event.target === ref.current) close() }}>
    <div className="dialog-body">
      <div className="row between"><h2>{title}</h2>
        <button className="icon" aria-label="Close dialog" onClick={close}><X /></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function Meter({ value, max, label }) {
  return <div className="meter" role="progressbar" aria-label={label} aria-valuemin={0}
    aria-valuenow={Math.min(value, max)} aria-valuemax={max}>
    <i style={{ width: `${Math.min(100, 100 * value / max)}%` }} />
  </div>
}

export function Box({ checked, change, label, children, disabled }) {
  return <label className="check">
    <input type="checkbox" disabled={disabled} checked={Boolean(checked)} onChange={change} aria-label={label} />
    <span className="box"><Check size={15} strokeWidth={3} /></span>
    {children}
  </label>
}

export function Panel({ title, action, icon: Icon, children, className = '' }) {
  return <section className={`panel ${className}`}>
    {title && <div className="panel-head row between">
      <h2>{Icon && <Icon size={21} />}{title}</h2>{action}
    </div>}
    {children}
  </section>
}

export function Tabs({ tabs, current, select }) {
  return <div className="tabs row">{tabs.map(t => <button key={t} aria-pressed={current === t}
    onClick={() => select(t)}>{t}</button>)}</div>
}

export function Fields({ object, update, fields }) {
  return Object.entries(fields).map(([key, title]) => <label key={key}>{title}
    <textarea rows="2" value={object[key] ?? ''} onChange={e => update({ [key]: e.target.value })} />
  </label>)
}
