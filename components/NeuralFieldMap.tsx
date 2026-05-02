'use client'
import { useState } from 'react'
import type { Plot } from '@/lib/types'

type Props = {
  plots: Plot[]
  neural: boolean
  onToggleNeural: () => void
}

type TooltipData = {
  plot: Plot
  x: number
  y: number
}

function getDotBg(plot: Plot, neural: boolean): string {
  if (!neural) return '#CBD5E1'
  return plot.status === 'healthy' ? '#003314' : '#804200'
}

function getDotOpacity(plot: Plot, neural: boolean): number {
  if (!neural) return 1
  // Map health 0-100 to opacity 0.4-1
  return 0.4 + (plot.health / 100) * 0.6
}

export default function NeuralFieldMap({ plots, neural, onToggleNeural }: Props) {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null)

  const alertCount = plots.filter(p => p.status === 'warning').length

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E2E8F0]">
        <div>
          <div className="text-xs font-semibold text-[#1e293b] tracking-wide uppercase">
            Neural Field Map
          </div>
          <div className="text-[10px] font-mono text-[#94a3b8] mt-0.5">
            {alertCount} warning{alertCount !== 1 ? 's' : ''} · 100 plots
          </div>
        </div>
        <button
          onClick={onToggleNeural}
          className={`
            text-[10px] font-mono px-3 py-1.5 rounded border transition-all tracking-wide
            ${neural
              ? 'bg-[#000099] text-white border-[#000099]'
              : 'bg-white text-[#94a3b8] border-[#E2E8F0] hover:border-[#000099] hover:text-[#000099]'
            }
          `}
        >
          NEURAL {neural ? 'ON' : 'OFF'}
        </button>
      </div>

      {/* Grid */}
      <div className="p-4 flex-1 flex items-center justify-center">
        <div className="relative">
          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}
          >
            {plots.map(plot => (
              <div
                key={plot.id}
                className="relative flex items-center justify-center cursor-crosshair"
                style={{ width: 22, height: 22 }}
                onMouseEnter={e => {
                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
                  setTooltip({ plot, x: rect.left, y: rect.top })
                }}
                onMouseLeave={() => setTooltip(null)}
              >
                <div
                  className="rounded-full transition-all duration-700"
                  style={{
                    width: neural ? 10 : 8,
                    height: neural ? 10 : 8,
                    background: getDotBg(plot, neural),
                    opacity: getDotOpacity(plot, neural),
                    boxShadow: neural && plot.status === 'healthy'
                      ? '0 0 4px rgba(0,51,20,0.4)'
                      : neural && plot.status === 'warning'
                      ? '0 0 4px rgba(128,66,0,0.4)'
                      : 'none',
                  }}
                />
              </div>
            ))}
          </div>

          {/* Tooltip (fixed via portal-like positioning) */}
          {tooltip && (
            <div
              className="fixed z-50 pointer-events-none"
              style={{
                left: tooltip.x + 28,
                top: tooltip.y - 8,
              }}
            >
              <div className="bg-[#1e293b] text-white text-[11px] font-mono rounded px-3 py-2 shadow-xl leading-relaxed min-w-[140px]">
                <div className="text-[#94a3b8] mb-1">
                  Plot ({tooltip.plot.x}, {tooltip.plot.y})
                </div>
                <div className={tooltip.plot.status === 'warning' ? 'text-[#fbbf24]' : 'text-emerald-400'}>
                  {tooltip.plot.status.toUpperCase()}
                </div>
                <div className="mt-1 space-y-0.5 text-[#cbd5e1]">
                  <div>Health {tooltip.plot.health.toFixed(1)}%</div>
                  <div>H₂O {tooltip.plot.moisture.toFixed(1)}%</div>
                  <div>pH {tooltip.plot.ph.toFixed(2)}</div>
                  <div>N{tooltip.plot.npk.n.toFixed(0)} P{tooltip.plot.npk.p.toFixed(0)} K{tooltip.plot.npk.k.toFixed(0)}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 pb-3 flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-[#003314]" />
          <span className="text-[10px] text-[#64748b] font-mono">Healthy</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-[#804200]" />
          <span className="text-[10px] text-[#64748b] font-mono">Warning</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-[#CBD5E1]" />
          <span className="text-[10px] text-[#64748b] font-mono">Inactive</span>
        </div>
      </div>
    </div>
  )
}
