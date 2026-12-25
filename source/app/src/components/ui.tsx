import { useState, type ReactNode } from 'react'

export function Section({ title, children, defaultOpen = true, right }: { title: string; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-line">
      <div className="flex items-center">
        <button className="flex flex-1 items-center gap-2 px-3 py-2.5 text-left text-[12px] font-semibold uppercase tracking-wide text-mute hover:text-txt" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className={`inline-block transition-transform ${open ? 'rotate-90' : ''}`}>›</span>{title}
        </button>
        {right}
      </div>
      {open && <div className="px-3 pb-3">{children}</div>}
    </div>
  )
}

export function Toggle({ label, checked, onChange, color }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; color?: string }) {
  return (
    <label className="flex min-h-[30px] cursor-pointer items-center gap-2 rounded px-1 hover:bg-panel2">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      {color && <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />}
      <span className="flex-1">{label}</span>
    </label>
  )
}

export function Btn({ active, children, onClick, title, className = '' }: { active?: boolean; children: ReactNode; onClick: () => void; title?: string; className?: string }) {
  return (
    <button title={title} aria-pressed={active} onClick={onClick}
      className={`min-h-[30px] rounded-md px-2.5 text-[13px] font-medium transition-colors ${active ? 'bg-accent text-white' : 'text-mute hover:bg-panel2 hover:text-txt'} ${className}`}>
      {children}
    </button>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1 text-[12px] text-mute">{label}{children}</label>
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: 'up' | 'down' }) {
  return (
    <div className="rounded-lg bg-panel2 px-3 py-2">
      <div className="text-[11px] text-mute">{label}</div>
      <div className={`text-[16px] font-semibold ${tone === 'up' ? 'text-up' : tone === 'down' ? 'text-down' : 'text-txt'}`}>{value}</div>
    </div>
  )
}
