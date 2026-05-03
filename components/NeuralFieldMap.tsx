'use client'
import { useState } from 'react'
import Image from 'next/image'
import type { Plot, Recommendation } from '@/lib/types'

type Props = {
  plots: Plot[]
  recommendations: Recommendation[]
}

const SECTOR_ROWS = ['A','B','C','D','E','F','G','H','I','J']
function sectorLabel(x: number, y: number) { return `${SECTOR_ROWS[y]}${x + 1}` }

function dotColor(plot: Plot, neural: boolean): string {
  if (!neural) return '#CBD5E1'
  if (plot.status === 'critical') return '#7F0000'
  if (plot.status === 'warning')  return '#804200'
  return '#003314'
}

function dotOpacity(plot: Plot, neural: boolean): number {
  if (!neural) return 0.6
  if (plot.status === 'critical') return 1
  return 0.35 + (plot.health / 100) * 0.65
}

function dotSize(plot: Plot, neural: boolean): number {
  if (!neural) return 7
  if (plot.status === 'critical') return 12
  if (plot.status === 'warning')  return 10
  return 9
}

function getRecommendationForPlot(plotId: string, recs: Recommendation[]): Recommendation | null {
  return recs.find(r => r.targetPlots.includes(plotId)) ?? null
}

type DetailCardProps = {
  plot: Plot
  rec: Recommendation | null
  onClose: () => void
}

function PlotDetailCard({ plot, rec, onClose }: DetailCardProps) {
  const statusColors = {
    healthy:  { bg: 'bg-emerald-50',  text: 'text-emerald-700',  border: 'border-emerald-200' },
    warning:  { bg: 'bg-amber-50',    text: 'text-amber-700',    border: 'border-amber-200' },
    critical: { bg: 'bg-red-50',      text: 'text-red-700',      border: 'border-red-200' },
  }
  const style = statusColors[plot.status]

  return (
    <div className="absolute right-0 top-0 z-40 w-52 bg-white border border-[#E2E8F0] rounded-lg shadow-lg p-4 plot-detail-in">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="text-[10px] font-mono text-[#94a3b8]">Sector</div>
          <div className="text-sm font-semibold font-mono text-[#1e293b]">
            {sectorLabel(plot.x, plot.y)}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border font-medium uppercase ${style.bg} ${style.text} ${style.border}`}>
            {plot.status}
          </span>
          <button onClick={onClose} className="text-[10px] text-[#94a3b8] hover:text-[#475569]">✕</button>
        </div>
      </div>

      <div className="space-y-2">
        {[
          { label: 'Health',   value: `${plot.health.toFixed(1)}%`,   bar: plot.health,            color: plot.status === 'healthy' ? '#003314' : '#804200' },
          { label: 'Moisture', value: `${plot.moisture.toFixed(1)}%`,  bar: plot.moisture,           color: '#000099' },
          { label: 'pH',       value: plot.ph.toFixed(2),              bar: ((plot.ph - 4.5) / 4.5) * 100, color: '#475569' },
        ].map(item => (
          <div key={item.label}>
            <div className="flex justify-between mb-0.5">
              <span className="text-[10px] font-mono text-[#94a3b8]">{item.label}</span>
              <span className="text-[10px] font-mono font-semibold text-[#1e293b]">{item.value}</span>
            </div>
            <div className="h-1 bg-[#F1F5F9] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${item.bar}%`, background: item.color }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 pt-2 border-t border-[#F1F5F9]">
        <div className="text-[10px] font-mono text-[#94a3b8] mb-0.5">Crop</div>
        <div className="text-[11px] font-mono font-semibold text-[#1e293b]">{plot.cropType}</div>
      </div>

      <div className="mt-2 pt-2 border-t border-[#F1F5F9]">
        <div className="text-[10px] font-mono text-[#94a3b8] mb-1">NPK</div>
        <div className="flex gap-3">
          {(['n', 'p', 'k'] as const).map(k => (
            <div key={k} className="flex-1 text-center">
              <div className="text-[9px] font-mono text-[#94a3b8] uppercase">{k}</div>
              <div className="text-[11px] font-mono font-semibold text-[#1e293b]">
                {plot.npk[k].toFixed(0)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {rec && (
        <div className="mt-2 pt-2 border-t border-[#F1F5F9]">
          <div className="text-[10px] font-mono text-[#000099] mb-1 flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-[#000099] animate-pulse inline-block" />
            AI Recommendation
          </div>
          <p className="text-[10px] font-mono text-[#334155] leading-snug">{rec.message}</p>
        </div>
      )}
    </div>
  )
}

export default function NeuralFieldMap({ plots, recommendations }: Props) {
  const neural = true
  const [hovered, setHovered]       = useState<Plot | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 })
  const [selected, setSelected]     = useState<Plot | null>(null)
  const [viewMode, setViewMode]     = useState<'grid' | 'visual'>('grid')

  const alertCount    = plots.filter(p => p.status === 'warning').length
  const criticalCount = plots.filter(p => p.status === 'critical').length

  return (
    <div className="h-full bg-white border border-[#E2E8F0] rounded-lg flex flex-col relative">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#E2E8F0] flex-shrink-0">
        <div>
          <div className="text-xs font-semibold text-[#1e293b] tracking-wide uppercase">Neural Field Map</div>
          <div className="text-[10px] font-mono text-[#94a3b8] mt-0.5">
            {criticalCount > 0 && <span className="text-red-600 font-semibold">{criticalCount} critical · </span>}
            {alertCount} warning · 100 plots
          </div>
        </div>

        {/* View mode toggle */}
        <div className="flex bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-0.5">
          {(['grid', 'visual'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`text-[10px] font-mono px-3 py-1 rounded transition-all tracking-wide capitalize ${
                viewMode === mode
                  ? 'bg-[#000099] text-white'
                  : 'text-[#94a3b8] hover:text-[#1e293b]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Visual mode */}
      {viewMode === 'visual' && (
        <div className="flex-1 relative overflow-hidden rounded-b-lg bg-white">
          <Image
            src="/New field visual.png"
            alt="Field visual"
            fill
            className="object-contain object-center"
            priority
          />
          {/* Status overlay */}
          <div className="absolute bottom-4 left-4 flex gap-2">
            {criticalCount > 0 && (
              <div className="bg-black/60 backdrop-blur-sm text-red-400 text-[10px] font-mono px-2.5 py-1.5 rounded-lg border border-red-900/40">
                ● {criticalCount} critical
              </div>
            )}
            {alertCount > 0 && (
              <div className="bg-black/60 backdrop-blur-sm text-amber-400 text-[10px] font-mono px-2.5 py-1.5 rounded-lg border border-amber-900/40">
                ● {alertCount} warning
              </div>
            )}
            <div className="bg-black/60 backdrop-blur-sm text-emerald-400 text-[10px] font-mono px-2.5 py-1.5 rounded-lg border border-emerald-900/40">
              ● {100 - criticalCount - alertCount} healthy
            </div>
          </div>
        </div>
      )}

      {/* Grid mode */}
      {viewMode === 'grid' && (
        <>
          {/* Grid area — overflow-hidden prevents dot grid from inflating scroll height */}
          <div className="p-4 flex-1 flex items-center justify-center overflow-hidden">
            <div className="relative">
              {/* Sector row labels */}
              <div className="absolute -left-5 top-0 flex flex-col" style={{ gap: 6 }}>
                {SECTOR_ROWS.map(r => (
                  <div key={r} className="text-[8px] font-mono text-[#CBD5E1]" style={{ height: 22, lineHeight: '22px' }}>{r}</div>
                ))}
              </div>

              <div className="grid gap-1.5" style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}>
                {plots.map(plot => {
                  const isCritical = plot.status === 'critical'
                  const isSelected = selected?.id === plot.id
                  return (
                    <div
                      key={plot.id}
                      className="flex items-center justify-center cursor-pointer"
                      style={{ width: 22, height: 22 }}
                      onMouseEnter={e => {
                        const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
                        setHovered(plot)
                        setTooltipPos({ x: r.left, y: r.top })
                      }}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => setSelected(prev => prev?.id === plot.id ? null : plot)}
                    >
                      <div
                        className={`rounded-full transition-all duration-500 ${isCritical ? 'dot-critical' : ''}`}
                        style={{
                          width: isSelected ? dotSize(plot, neural) + 3 : dotSize(plot, neural),
                          height: isSelected ? dotSize(plot, neural) + 3 : dotSize(plot, neural),
                          background: dotColor(plot, neural),
                          opacity: dotOpacity(plot, neural),
                          outline: isSelected ? `2px solid ${dotColor(plot, neural)}` : 'none',
                          outlineOffset: 2,
                          boxShadow: neural && plot.status !== 'healthy'
                            ? `0 0 6px ${dotColor(plot, neural)}66`
                            : 'none',
                        }}
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Plot detail card */}
          {selected && (
            <div className="absolute right-4 top-16 z-40">
              <PlotDetailCard
                plot={selected}
                rec={getRecommendationForPlot(selected.id, recommendations)}
                onClose={() => setSelected(null)}
              />
            </div>
          )}

          {/* Hover tooltip (fixed) */}
          {hovered && !selected && (
            <div
              className="fixed z-50 pointer-events-none"
              style={{ left: tooltipPos.x + 28, top: tooltipPos.y - 8 }}
            >
              <div className="bg-[#1e293b] text-white text-[11px] font-mono rounded px-3 py-2 shadow-xl leading-relaxed min-w-[130px]">
                <div className="text-[#94a3b8] mb-1">
                  {sectorLabel(hovered.x, hovered.y)} ({hovered.x},{hovered.y})
                </div>
                <div className={
                  hovered.status === 'critical' ? 'text-red-400' :
                  hovered.status === 'warning'  ? 'text-[#fbbf24]' : 'text-emerald-400'
                }>
                  {hovered.status.toUpperCase()}
                </div>
                <div className="mt-1 space-y-0.5 text-[#cbd5e1]">
                  <div className="text-[#94a3b8]">{hovered.cropType}</div>
                  <div>Health {hovered.health.toFixed(1)}%</div>
                  <div>H₂O {hovered.moisture.toFixed(1)}%</div>
                  <div>pH {hovered.ph.toFixed(2)}</div>
                </div>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="px-4 pb-3 flex items-center gap-4 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#003314]" />
              <span className="text-[10px] text-[#64748b] font-mono">Healthy</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#804200]" />
              <span className="text-[10px] text-[#64748b] font-mono">Warning</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#7F0000]" />
              <span className="text-[10px] text-[#64748b] font-mono">Critical</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
