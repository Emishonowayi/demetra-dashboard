import type { Plot } from '@/lib/types'

type Props = { plots: Plot[] }

function Bar({ value, max = 100, color }: { value: number; max?: number; color: string }) {
  return (
    <div className="h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${(value / max) * 100}%`, background: color }}
      />
    </div>
  )
}

export default function SoilIntelligence({ plots }: Props) {
  const avgPh = plots.reduce((s, p) => s + p.ph, 0) / plots.length
  const avgMoisture = plots.reduce((s, p) => s + p.moisture, 0) / plots.length
  const avgN = plots.reduce((s, p) => s + p.npk.n, 0) / plots.length
  const avgP = plots.reduce((s, p) => s + p.npk.p, 0) / plots.length
  const avgK = plots.reduce((s, p) => s + p.npk.k, 0) / plots.length

  const metrics = [
    { label: 'pH Level', value: avgPh.toFixed(2), bar: ((avgPh - 4.5) / 4.5) * 100, color: '#000099', unit: '' },
    { label: 'Moisture', value: avgMoisture.toFixed(1), bar: avgMoisture, color: '#003314', unit: '%' },
    { label: 'Nitrogen (N)', value: avgN.toFixed(1), bar: avgN, color: '#2563eb', unit: '' },
    { label: 'Phosphorus (P)', value: avgP.toFixed(1), bar: avgP, color: '#059669', unit: '' },
    { label: 'Potassium (K)', value: avgK.toFixed(1), bar: avgK, color: '#d97706', unit: '' },
  ]

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg p-5">
      <div className="text-xs font-semibold text-[#1e293b] tracking-wide uppercase mb-4">
        Soil Intelligence
      </div>
      <div className="space-y-4">
        {metrics.map(m => (
          <div key={m.label}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono text-[#64748b]">{m.label}</span>
              <span className="text-[11px] font-mono font-semibold text-[#1e293b]">
                {m.value}{m.unit}
              </span>
            </div>
            <Bar value={m.bar} color={m.color} />
          </div>
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-[#F1F5F9] grid grid-cols-3 gap-3">
        {[
          { label: 'Optimal pH', range: '6.0 – 7.5', ok: avgPh >= 6.0 && avgPh <= 7.5 },
          { label: 'Moisture', range: '30 – 60%', ok: avgMoisture >= 30 && avgMoisture <= 60 },
          { label: 'NPK Balance', range: 'N≥P≥K', ok: avgN >= avgP && avgP >= avgK },
        ].map(item => (
          <div key={item.label} className="text-center">
            <div className={`text-[10px] font-mono font-semibold ${item.ok ? 'text-emerald-600' : 'text-amber-600'}`}>
              {item.ok ? '✓ IN RANGE' : '⚠ CHECK'}
            </div>
            <div className="text-[10px] font-mono text-[#94a3b8] mt-0.5">{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
