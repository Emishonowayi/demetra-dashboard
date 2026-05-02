type Props = {
  label: string
  value: string
  sub?: string
  accent?: 'default' | 'alert' | 'healthy'
  mono?: boolean
}

const accentStyles = {
  default: 'text-[#000099]',
  alert: 'text-[#804200]',
  healthy: 'text-[#003314]',
}

export default function KPICard({ label, value, sub, accent = 'default', mono = false }: Props) {
  return (
    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-5 py-4 flex flex-col gap-1 min-w-0">
      <span className="text-[11px] tracking-widest uppercase text-[#94a3b8] font-medium">
        {label}
      </span>
      <span className={`text-2xl font-semibold leading-none ${accentStyles[accent]} ${mono ? 'font-mono' : ''}`}>
        {value}
      </span>
      {sub && (
        <span className="text-[11px] text-[#94a3b8] font-mono mt-0.5">{sub}</span>
      )}
    </div>
  )
}
