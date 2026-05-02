import type { Hardware } from '@/lib/types'

type Props = {
  hardware: Hardware
}

const SENSOR_STYLES: Record<Hardware['sensorStatus'], { label: string; dot: string; text: string }> = {
  online:  { label: 'Online',  dot: 'bg-emerald-500', text: 'text-emerald-700' },
  delayed: { label: 'Delayed', dot: 'bg-amber-500',   text: 'text-amber-700' },
  offline: { label: 'Offline', dot: 'bg-red-500',     text: 'text-red-700' },
}

const DRONE_STYLES: Record<Hardware['droneStatus'], { label: string; dot: string; text: string }> = {
  active:      { label: 'Active',      dot: 'bg-emerald-500', text: 'text-emerald-700' },
  idle:        { label: 'Idle',        dot: 'bg-[#CBD5E1]',   text: 'text-[#64748b]' },
  maintenance: { label: 'Maintenance', dot: 'bg-amber-500',   text: 'text-amber-700' },
}

function StatusBadge({
  label, status, dotClass, textClass,
}: {
  label: string; status: string; dotClass: string; textClass: string
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-[#F1F5F9] last:border-0">
      <span className="text-[11px] font-mono text-[#94a3b8]">{label}</span>
      <div className="flex items-center gap-2">
        <span className={`w-1.5 h-1.5 rounded-full ${dotClass} animate-pulse`} />
        <span className={`text-[11px] font-mono font-medium ${textClass}`}>{status}</span>
      </div>
    </div>
  )
}

export default function HardwareStatus({ hardware }: Props) {
  const sensor = SENSOR_STYLES[hardware.sensorStatus]
  const drone = DRONE_STYLES[hardware.droneStatus]

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg px-4 py-3">
      <div className="text-[10px] font-mono tracking-widest text-[#94a3b8] uppercase mb-2">
        Hardware
      </div>
      <StatusBadge
        label="Sensor Array"
        status={sensor.label}
        dotClass={sensor.dot}
        textClass={sensor.text}
      />
      <StatusBadge
        label="Drone Fleet"
        status={drone.label}
        dotClass={drone.dot}
        textClass={drone.text}
      />
    </div>
  )
}
