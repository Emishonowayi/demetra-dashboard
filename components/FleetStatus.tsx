import type { Hardware } from '@/lib/types'

type Props = { hardware: Hardware }

const SENSOR_STYLE: Record<Hardware['sensorStatus'], { dot: string; text: string; label: string }> = {
  online:  { dot: 'bg-emerald-500', text: 'text-emerald-700', label: 'Online' },
  delayed: { dot: 'bg-amber-500',   text: 'text-amber-700',   label: 'Delayed' },
  offline: { dot: 'bg-red-500',     text: 'text-red-700',     label: 'Offline' },
}

const DRONE_STYLE: Record<string, { dot: string; text: string }> = {
  scanning:    { dot: 'bg-[#000099] animate-pulse', text: 'text-[#000099]' },
  idle:        { dot: 'bg-[#CBD5E1]',               text: 'text-[#64748b]' },
  maintenance: { dot: 'bg-amber-500',               text: 'text-amber-700' },
}

export default function FleetStatus({ hardware }: Props) {
  const { sensorStatus, droneFleet } = hardware
  const sensor = SENSOR_STYLE[sensorStatus]
  const scanningCount = droneFleet.filter(d => d.status === 'scanning').length

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] font-mono tracking-widest text-[#94a3b8] uppercase">
          Fleet Status
        </div>
        <div className="text-[9px] font-mono text-[#94a3b8]">
          {scanningCount}/{droneFleet.length} scanning
        </div>
      </div>

      {/* Sensor array */}
      <div className="flex items-center justify-between py-2 border-b border-[#F1F5F9]">
        <span className="text-[11px] font-mono text-[#64748b]">Sensor Array</span>
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${sensor.dot}`} />
          <span className={`text-[11px] font-mono font-medium ${sensor.text}`}>{sensor.label}</span>
        </div>
      </div>

      {/* Drone fleet */}
      <div className="space-y-0">
        {droneFleet.map((drone) => {
          const style = DRONE_STYLE[drone.status] ?? DRONE_STYLE.idle
          return (
            <div key={drone.id} className="flex items-center justify-between py-1.5 border-b border-[#F1F5F9] last:border-0">
              <div className="flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${style.dot}`} />
                <span className="text-[11px] font-mono text-[#64748b]">{drone.name}</span>
              </div>
              <span className={`text-[10px] font-mono font-medium uppercase tracking-wide ${style.text}`}>
                {drone.status}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
