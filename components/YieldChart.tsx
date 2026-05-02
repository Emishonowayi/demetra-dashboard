'use client'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts'
import type { YieldData } from '@/lib/types'

type Props = {
  yieldData: YieldData
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: { value: number; name: string }[] }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#1e293b] text-white text-[11px] font-mono px-3 py-2 rounded shadow-xl">
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className={p.name === 'current' ? 'text-[#6b8cff]' : 'text-[#c4956a]'}>
            {p.name === 'current' ? 'Current' : 'Historical'}
          </span>
          <span className="text-white">{p.value.toFixed(1)}</span>
        </div>
      ))}
    </div>
  )
}

export default function YieldChart({ yieldData }: Props) {
  const { history, projectedYield, confidence } = yieldData

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg flex flex-col h-full">
      <div className="flex items-start justify-between px-4 py-3 border-b border-[#E2E8F0]">
        <div>
          <div className="text-xs font-semibold text-[#1e293b] tracking-wide uppercase">
            Yield Forecast
          </div>
          <div className="text-[10px] font-mono text-[#94a3b8] mt-0.5">
            Projected · Current vs Historical
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold font-mono text-[#000099]">
            {projectedYield.toFixed(1)}
          </div>
          <div className="text-[10px] font-mono text-[#94a3b8]">
            CI {(confidence * 100).toFixed(0)}%
          </div>
        </div>
      </div>

      <div className="flex-1 px-2 py-4 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={history} margin={{ top: 4, right: 16, bottom: 4, left: -8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis
              dataKey="tick"
              tick={{ fontSize: 9, fontFamily: 'var(--font-geist-mono)', fill: '#94a3b8' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fontSize: 9, fontFamily: 'var(--font-geist-mono)', fill: '#94a3b8' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={projectedYield}
              stroke="#000099"
              strokeDasharray="2 4"
              strokeOpacity={0.25}
            />
            <Line
              type="monotone"
              dataKey="historical"
              stroke="#804200"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              dot={false}
              isAnimationActive={false}
              name="historical"
            />
            <Line
              type="monotone"
              dataKey="current"
              stroke="#000099"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              name="current"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="px-4 pb-3 flex items-center gap-5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-0.5 bg-[#000099]" />
          <span className="text-[10px] text-[#64748b] font-mono">Current</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-0.5 bg-[#804200] border-dashed" style={{ borderTop: '2px dashed #804200', background: 'none' }} />
          <span className="text-[10px] text-[#64748b] font-mono">Historical</span>
        </div>
      </div>
    </div>
  )
}
