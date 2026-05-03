import type { ActiveTab } from '@/lib/types'

const NAV_ITEMS: { id: ActiveTab; label: string; icon: string }[] = [
  { id: 'overview',  label: 'Overview',        icon: '⬡' },
  { id: 'field',     label: 'Field Mapping',   icon: '⊞' },
  { id: 'soil',      label: 'Soil Intel',      icon: '◎' },
  { id: 'yield',     label: 'Yield Forecast',  icon: '⟋' },
  { id: 'hardware',  label: 'Fleet Status',    icon: '◈' },
]

type Props = {
  active: ActiveTab
  onSelect: (tab: ActiveTab) => void
  tick: number
}

export default function LeftNav({ active, onSelect, tick }: Props) {
  return (
    <aside className="w-[200px] flex-shrink-0 border-r border-[#E2E8F0] bg-[#F8FAFC] flex flex-col h-full">
      <div className="px-5 py-5 border-b border-[#E2E8F0]">
        <div className="text-[9px] tracking-[0.25em] text-[#94a3b8] font-mono uppercase mb-1">
          Demetra
        </div>
        <div className="text-[13px] font-semibold text-[#000099] leading-tight">
          Intelligence Command
        </div>
        <div className="mt-2.5 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
          <span className="text-[10px] font-mono text-[#94a3b8]">LIVE · TICK {String(tick).padStart(3, '0')}</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`
              relative w-full flex items-center gap-2.5 px-3 py-2.5 rounded text-[13px] transition-all
              ${active === item.id
                ? 'text-[#000099] font-medium bg-white border border-[#E2E8F0] shadow-sm'
                : 'text-[#64748b] hover:text-[#1e293b] hover:bg-white/60'
              }
            `}
          >
            {active === item.id && (
              <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-[#000099] rounded-r-full" />
            )}
            <span className="font-mono text-[11px] opacity-50 flex-shrink-0">{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-[#E2E8F0]">
        <div className="text-[9px] font-mono text-[#cbd5e1] leading-relaxed">
          v0.3.0-poc<br />
          Synthetic simulation
        </div>
      </div>
    </aside>
  )
}
