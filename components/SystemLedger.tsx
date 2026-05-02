'use client'
import { useRef } from 'react'
import type { LedgerEvent } from '@/lib/types'

type Props = {
  events: LedgerEvent[]
}

const TYPE_STYLES: Record<LedgerEvent['type'], { label: string; color: string }> = {
  irrigation: { label: 'IRRIG', color: '#000099' },
  nutrient:   { label: 'NUTR',  color: '#003314' },
  alert:      { label: 'ALERT', color: '#804200' },
  system:     { label: 'SYS',   color: '#475569' },
}

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export default function SystemLedger({ events }: Props) {
  const seenRef = useRef<Set<string>>(new Set())

  return (
    <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-col" style={{ height: 180 }}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#E2E8F0]">
        <div className="text-[10px] font-mono tracking-widest text-[#94a3b8] uppercase">
          System Ledger
        </div>
        <div className="text-[10px] font-mono text-[#94a3b8]">
          {events.length} event{events.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-1 space-y-0">
        {events.map(event => {
          const isNew = !seenRef.current.has(event.id)
          if (isNew) seenRef.current.add(event.id)
          const style = TYPE_STYLES[event.type]

          return (
            <div
              key={event.id}
              className={`flex items-start gap-3 py-1.5 border-b border-[#F1F5F9] last:border-0 ${isNew ? 'ledger-entry' : ''}`}
            >
              <span className="text-[10px] font-mono text-[#94a3b8] pt-0.5 flex-shrink-0 w-20">
                {formatTime(event.timestamp)}
              </span>
              <span
                className="text-[10px] font-mono font-medium flex-shrink-0 w-12 pt-0.5"
                style={{ color: style.color }}
              >
                {style.label}
              </span>
              <span className="text-[11px] text-[#334155] font-mono leading-snug">
                {event.message}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
