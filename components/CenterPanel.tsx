'use client'
import type { SystemState, ActiveTab } from '@/lib/types'
import KPICard from './KPICard'
import NeuralFieldMap from './NeuralFieldMap'
import YieldChart from './YieldChart'
import FleetStatus from './FleetStatus'

const TAB_TITLES: Record<ActiveTab, string> = {
  overview: 'Command Overview',
  field:    'Field Mapping',
  soil:     'Soil Intelligence',
  yield:    'Yield Forecaster',
  hardware: 'Fleet Status',
}

type Props = {
  state: SystemState
  tab: ActiveTab
  processing: boolean
}

export default function CenterPanel({ state, tab, processing }: Props) {
  const { plots, yieldData, hardware, tick, recommendations, pendingInterventions } = state

  const alertCount    = plots.filter(p => p.status === 'warning').length
  const criticalCount = plots.filter(p => p.status === 'critical').length
  const totalIssues   = alertCount + criticalCount
  const avgPh         = plots.reduce((s, p) => s + p.ph, 0) / plots.length
  const avgMoisture   = plots.reduce((s, p) => s + p.moisture, 0) / plots.length
  const avgHealth     = plots.reduce((s, p) => s + p.health, 0) / plots.length

  const alertAccent = criticalCount > 0 || totalIssues > 15 ? 'alert' : 'healthy'
  const alertSub    = criticalCount > 0
    ? `${criticalCount} critical · ${alertCount} warning`
    : `${alertCount} warning plots`

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden neural-bg">
      {/* Top bar */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-sm flex-shrink-0">
        <div>
          <h1 className="text-[13px] font-semibold text-[#1e293b] tracking-wide">
            {TAB_TITLES[tab]}
          </h1>
          <p className="text-[10px] font-mono text-[#94a3b8] mt-0.5">
            Synthetic simulation · updates every 5s · tick {tick}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {pendingInterventions.length > 0 && (
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-[#000099] animate-pulse" />
              <span className="text-[10px] font-mono text-[#000099]">
                {pendingInterventions.length} intervention{pendingInterventions.length !== 1 ? 's' : ''} active
              </span>
            </div>
          )}
          {processing && (
            <span className="text-[10px] font-mono text-[#94a3b8] animate-pulse">● PROCESSING</span>
          )}
          <div className="text-[11px] font-mono text-[#94a3b8]">
            {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
          </div>
        </div>
      </header>

      {/* Scrollable content — no overflow here so h-full resolves against concrete px height */}
      <main className="flex-1 min-h-0">

        {tab === 'overview' && (
          <div className="h-full flex flex-col gap-4 p-5 overflow-y-auto">
            {/* KPI Ribbon */}
            <div className="grid grid-cols-4 gap-3 flex-shrink-0">
              <KPICard
                label="Yield Index"
                value={yieldData.projectedYield.toFixed(1)}
                sub={`CI ${(yieldData.confidence * 100).toFixed(0)}% confidence`}
                accent="default"
                mono
              />
              <KPICard
                label="Soil pH"
                value={avgPh.toFixed(2)}
                sub="Average across all plots"
                accent="healthy"
                mono
              />
              <KPICard
                label="H₂O"
                value={`${avgMoisture.toFixed(1)}%`}
                sub="Average moisture level"
                accent="default"
                mono
              />
              <KPICard
                label="Alerts"
                value={String(totalIssues)}
                sub={alertSub}
                accent={alertAccent}
                mono
              />
            </div>

            {/* Neural Field Map — middle, fills remaining height */}
            <div className="flex-1 min-h-[280px]">
              <NeuralFieldMap
                plots={plots}
                recommendations={recommendations}
              />
            </div>

            {/* Yield Forecast (left) + Distribution & Fleet stacked (right) */}
            <div className="grid grid-cols-2 gap-4 [&>*]:min-w-0 flex-shrink-0">
              <YieldChart yieldData={yieldData} />

              <div className="flex flex-col gap-4 min-w-0">
                <div className="overflow-hidden bg-white/80 border border-[#E2E8F0] rounded-lg px-5 py-4">
                  <div className="text-[10px] font-mono tracking-widest text-[#94a3b8] uppercase mb-4">
                    Plot Health Distribution
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: 'Critical', count: criticalCount,                    color: '#7F0000', textColor: 'text-red-700',     range: '< 50%' },
                      { label: 'Warning',  count: alertCount,                       color: '#804200', textColor: 'text-amber-700',   range: '50–75%' },
                      { label: 'Healthy',  count: 100 - criticalCount - alertCount, color: '#003314', textColor: 'text-emerald-700', range: '> 75%' },
                    ].map(zone => (
                      <div key={zone.label} className="flex items-center gap-3">
                        <span className={`w-14 flex-shrink-0 text-[10px] font-mono font-medium ${zone.textColor}`}>
                          {zone.label}
                        </span>
                        <div className="flex-1 h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${zone.count}%`, background: zone.color }}
                          />
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0 w-20 justify-end">
                          <span className="text-[10px] font-mono font-semibold text-[#1e293b]">{zone.count}</span>
                          <span className="text-[9px] font-mono text-[#94a3b8]">{zone.range}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <FleetStatus hardware={hardware} />
              </div>
            </div>
          </div>
        )}

        {tab !== 'overview' && (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-2">
              <div className="text-[11px] font-mono font-semibold text-[#94a3b8] tracking-widest uppercase">
                {TAB_TITLES[tab]}
              </div>
              <div className="text-[10px] font-mono text-[#cbd5e1]">
                Module not active in this build
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}
