import type { ActiveTab } from '@/lib/types'

const NAV_ITEMS: { id: ActiveTab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: '⬡' },
  { id: 'field', label: 'Field Mapping', icon: '⊞' },
  { id: 'soil', label: 'Soil Intelligence', icon: '◎' },
  { id: 'yield', label: 'Yield Forecaster', icon: '⟋' },
  { id: 'hardware', label: 'Hardware Status', icon: '◈' },
]

type Props = {
  active: ActiveTab
  onSelect: (tab: ActiveTab) => void
  tick: number
}

export default function Sidebar({ active, onSelect, tick }: Props) {
  return (
    <aside className="w-56 flex-shrink-0 border-r border-[#E2E8F0] bg-[#F8FAFC] flex flex-col h-full">
      <div className="px-5 py-5 border-b border-[#E2E8F0]">
        <div className="text-[10px] tracking-[0.2em] text-[#64748b] font-mono uppercase mb-1">
          Demetra
        </div>
        <div className="text-sm font-semibold text-[#000099] leading-tight">
          Intelligence Command
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-mono text-[#64748b]">LIVE · TICK {tick}</span>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map(item => (
          <button
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`
              w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm transition-all
              ${active === item.id
                ? 'text-[#000099] font-medium bg-white border border-[#E2E8F0] shadow-sm'
                : 'text-[#475569] hover:text-[#1e293b] hover:bg-white/60'
              }
            `}
          >
            {active === item.id && (
              <span className="absolute left-3 w-0.5 h-5 bg-[#000099] rounded-full" />
            )}
            <span className="font-mono text-xs opacity-60">{item.icon}</span>
            <span>{item.label}</span>
            {active === item.id && (
              <span className="ml-auto w-1 h-1 rounded-full bg-[#000099]" />
            )}
          </button>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-[#E2E8F0]">
        <div className="text-[10px] font-mono text-[#94a3b8] leading-relaxed">
          v0.1.0-poc<br />
          Synthetic data only
        </div>
      </div>
    </aside>
  )
}
