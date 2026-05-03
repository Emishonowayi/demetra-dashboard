'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import type { SystemState, LedgerEvent, PendingIntervention, PendingRequest, Recommendation, Plan } from '@/lib/types'
import { PLANS } from '@/lib/simulation'
import { queryDemetra } from '@/lib/demetra-ai'

// ─── Collapsible Section ──────────────────────────────────────────────────────

function Section({ title, badge, defaultOpen, children }: {
  title: string
  badge?: number
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen ?? true)
  return (
    <div className="border-b border-[#E2E8F0]">
      <button
        onClick={() => setOpen(p => !p)}
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[#F8FAFC] transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono tracking-widest text-[#94a3b8] uppercase">{title}</span>
          {badge !== undefined && badge > 0 && (
            <span className="text-[9px] font-mono text-white bg-[#000099] px-1.5 py-0.5 rounded">{badge}</span>
          )}
        </div>
        <span className="text-[10px] text-[#94a3b8]">{open ? '▲' : '▼'}</span>
      </button>
      {open && children}
    </div>
  )
}

// ─── Plan Selector ────────────────────────────────────────────────────────────

function PlanSelector({ activePlanId, onSwitch }: { activePlanId: string; onSwitch: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const activePlan = PLANS.find(p => p.id === activePlanId) ?? PLANS[0]

  return (
    <div className="px-4 py-3 border-b border-[#E2E8F0] flex-shrink-0 relative">
      <div className="text-[9px] font-mono tracking-widest text-[#94a3b8] uppercase mb-1.5">
        Active Plan
      </div>
      <button
        onClick={() => setOpen(p => !p)}
        className="text-[11px] font-mono font-semibold text-[#1e293b] hover:text-[#000099] transition-colors"
      >
        {activePlan.name} ▾
      </button>
      <p className="text-[9px] font-mono text-[#94a3b8] mt-0.5">{activePlan.objective}</p>
      <div className="mt-1.5 h-1 bg-[#F1F5F9] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full bg-[#000099] transition-all duration-500"
          style={{ width: `${activePlan.progress}%` }}
        />
      </div>
      <div className="text-[9px] font-mono text-[#94a3b8] mt-0.5">{activePlan.progress}%</div>

      {open && (
        <div className="absolute left-4 right-4 top-full mt-1 z-50 bg-white border border-[#E2E8F0] rounded-lg shadow-lg py-1">
          {PLANS.map(plan => (
            <button
              key={plan.id}
              onClick={() => { onSwitch(plan.id); setOpen(false) }}
              className={`w-full text-left px-3 py-2 text-[10px] font-mono hover:bg-[#F8FAFC] transition-colors ${
                plan.id === activePlanId ? 'text-[#000099] font-semibold' : 'text-[#1e293b]'
              }`}
            >
              {plan.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── System Status ────────────────────────────────────────────────────────────

function SystemStatus({ state }: { state: SystemState }) {
  const critical = state.plots.filter(p => p.status === 'critical').length
  const warning  = state.plots.filter(p => p.status === 'warning').length
  const n        = state.pendingInterventions.length
  const pending  = state.pendingRequests.length

  const isStable = critical === 0

  let line: string
  if (critical > 0) {
    line = `${critical} critical · ${n} intervention${n !== 1 ? 's' : ''} · ${warning} warning`
  } else if (pending > 0) {
    line = `${pending} request${pending !== 1 ? 's' : ''} awaiting approval · ${warning} warning plots`
  } else if (n > 0) {
    line = `System stable · ${n} intervention${n !== 1 ? 's' : ''} active · ${warning} monitoring`
  } else if (warning > 0) {
    line = `System stable · ${warning} sector${warning !== 1 ? 's' : ''} in warning`
  } else {
    line = `All sectors nominal · passive monitoring`
  }

  return (
    <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex-shrink-0">
      <div className="flex items-center gap-1.5">
        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
          isStable ? 'bg-emerald-500' : 'bg-[#7F0000] animate-pulse'
        }`} />
        <p className="text-[10px] font-mono text-[#334155]">{line}</p>
      </div>
    </div>
  )
}

// ─── Active Recommendation ────────────────────────────────────────────────────

const PRIORITY_STYLE = {
  high:   { badge: 'bg-red-50 text-red-700 border-red-200',            dot: 'bg-[#7F0000]' },
  medium: { badge: 'bg-blue-50 text-[#000099] border-blue-200',        dot: 'bg-[#000099]' },
  low:    { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-[#003314]' },
}

const TIER_BADGE: Record<string, string> = {
  autonomous:        'bg-emerald-50 text-emerald-700 border-emerald-200',
  approval_required: 'bg-blue-50 text-[#000099] border-blue-200',
  escalated:         'bg-red-50 text-red-700 border-red-200',
}

const TIER_LABEL: Record<string, string> = {
  autonomous:        'AUTO',
  approval_required: 'APPROVAL REQ',
  escalated:         'ESCALATED',
}

function ActiveRecommendation({
  rec,
  processing,
  activePlanId,
}: {
  rec: Recommendation | null
  processing: boolean
  activePlanId: string
}) {
  const planName = PLANS.find(p => p.id === (rec?.planId ?? activePlanId))?.name ?? ''

  return (
    <>
      <div className="text-[9px] font-mono tracking-widest text-[#94a3b8] uppercase mb-2">
        Active Recommendation
      </div>

      {processing && !rec && (
        <div className="flex items-center gap-2 py-1">
          <div className="flex gap-0.5">
            {[0, 1, 2].map(i => (
              <span key={i} className="w-1 h-1 rounded-full bg-[#000099] animate-bounce"
                style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </div>
          <span className="text-[10px] font-mono text-[#94a3b8]">AI analysing field…</span>
        </div>
      )}

      {!processing && !rec && (
        <p className="text-[11px] font-mono text-[#94a3b8] italic">No active recommendation.</p>
      )}

      {rec && (() => {
        const s = PRIORITY_STYLE[rec.priority]
        return (
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3 space-y-2 rec-flash">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 animate-pulse ${s.dot}`} />
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase font-semibold tracking-wide ${s.badge}`}>
                {rec.priority}
              </span>
              <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase font-semibold tracking-wide ${TIER_BADGE[rec.autonomyTier]}`}>
                {TIER_LABEL[rec.autonomyTier]}
              </span>
              <span className="text-[9px] font-mono text-[#94a3b8]">
                {(rec.confidence * 100).toFixed(0)}% conf
              </span>
              {planName && (
                <span className="text-[9px] font-mono text-[#94a3b8] ml-auto">({planName})</span>
              )}
            </div>
            <p className="text-[12px] font-mono font-medium text-[#1e293b] leading-relaxed">{rec.message}</p>
            <div className="space-y-0.5">
              {rec.reasoning.map((r, i) => (
                <div key={i} className="flex items-start gap-1">
                  <span className="text-[#94a3b8] text-[9px] font-mono flex-shrink-0 mt-0.5">—</span>
                  <span className="text-[9px] font-mono text-[#64748b] leading-snug">{r}</span>
                </div>
              ))}
            </div>
            <p className="text-[10px] font-mono text-[#804200]">{rec.impact}</p>
          </div>
        )
      })()}
    </>
  )
}

// ─── Active Interventions (compact) ──────────────────────────────────────────

function ActiveInterventions({
  interventions,
  onPause,
  onCancel,
  activePlanId,
}: {
  interventions: PendingIntervention[]
  onPause:  (id: string) => void
  onCancel: (id: string) => void
  activePlanId: string
}) {
  if (interventions.length === 0) return null

  return (
    <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex-shrink-0">
      <div className="text-[9px] font-mono tracking-widest text-[#94a3b8] uppercase mb-1.5">
        Active Interventions
        <span className="ml-2 text-[#000099]">({interventions.length})</span>
      </div>
      <div className="space-y-1">
        {interventions.slice(0, 4).map(i => {
          const planName = PLANS.find(p => p.id === (i.planId ?? activePlanId))?.name ?? ''
          return (
            <div key={i.id} className="flex items-center gap-1.5 text-[9px] font-mono text-[#334155]">
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                i.paused ? 'bg-[#94a3b8]' : 'bg-[#000099] animate-pulse'
              }`} />
              <span className="flex-1 truncate">
                Sector {i.sector} — {i.type === 'irrigation' ? 'Irrigation' : 'Nutrient'}
                {planName ? ` (Plan: ${planName})` : ''}
                {' · '}
                {i.paused ? 'PAUSED' : `ETA ${i.ticksRemaining}c`}
              </span>
              <button
                onClick={() => onPause(i.id)}
                className="flex-shrink-0 text-[#64748b] hover:text-[#1e293b] transition-colors px-1"
              >
                {i.paused ? 'Resume' : 'Pause'}
              </button>
              <button
                onClick={() => onCancel(i.id)}
                className="flex-shrink-0 text-red-500 hover:text-red-700 transition-colors px-1"
              >
                Cancel
              </button>
            </div>
          )
        })}
        {interventions.length > 4 && (
          <p className="text-[9px] font-mono text-[#94a3b8]">+{interventions.length - 4} more</p>
        )}
      </div>
    </div>
  )
}

// ─── Requests Queue ───────────────────────────────────────────────────────────

const REQ_PRIORITY_STYLE: Record<PendingRequest['priority'], { badge: string; border: string; bg: string }> = {
  critical: { badge: 'text-red-700 bg-red-50 border-red-300',         border: 'border-red-200',    bg: 'bg-red-50/30' },
  high:     { badge: 'text-red-700 bg-red-50 border-red-200',         border: 'border-[#E2E8F0]',  bg: 'bg-white' },
  medium:   { badge: 'text-[#000099] bg-blue-50 border-blue-200',     border: 'border-[#E2E8F0]',  bg: 'bg-white' },
  low:      { badge: 'text-[#64748b] bg-[#F8FAFC] border-[#E2E8F0]', border: 'border-[#E2E8F0]',  bg: 'bg-white' },
}

function RequestCountdown({ expiresAt }: { expiresAt: number }) {
  const [secs, setSecs] = useState(() => Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)))

  useEffect(() => {
    const id = setInterval(() => {
      setSecs(Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)))
    }, 500)
    return () => clearInterval(id)
  }, [expiresAt])

  const urgent = secs <= 10
  return (
    <span className={`text-[9px] font-mono font-semibold tabular-nums ${urgent ? 'text-red-600 animate-pulse' : 'text-[#94a3b8]'}`}>
      {secs > 0 ? `${secs}s` : 'EXPIRED'}
    </span>
  )
}

function RequestsQueue({
  requests,
  onApprove,
  onModify,
  onDismiss,
}: {
  requests: PendingRequest[]
  onApprove: (id: string) => void
  onModify:  (id: string) => void
  onDismiss: (id: string) => void
}) {
  if (requests.length === 0) {
    return (
      <div className="px-4 py-3">
        <p className="text-[11px] font-mono text-[#94a3b8] italic">No pending requests.</p>
      </div>
    )
  }

  return (
    <div className="px-4 py-3 space-y-2">
      {requests.map(req => {
        const s = REQ_PRIORITY_STYLE[req.priority]
        const isEscalated = req.autonomyTier === 'escalated'
        const planName = PLANS.find(p => p.id === req.planId)?.name
        return (
          <div
            key={req.id}
            className={`rounded-lg border p-2.5 ${s.bg} ${s.border} ${isEscalated ? 'ring-1 ring-red-300' : ''}`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5">
                {isEscalated && (
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
                )}
                <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase font-semibold ${s.badge}`}>
                  {req.priority}
                </span>
                <span className="text-[9px] font-mono text-[#94a3b8]">Sector {req.sector}</span>
                <RequestCountdown expiresAt={req.expiresAt} />
              </div>
              {planName && (
                <span className="text-[9px] font-mono text-[#94a3b8]">({planName})</span>
              )}
            </div>
            <p className="text-[10px] font-mono text-[#1e293b] leading-snug mb-2">{req.message}</p>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onApprove(req.id)}
                className="flex-1 text-[9px] font-mono font-semibold text-white bg-[#000099] hover:bg-[#000077] px-2 py-1 rounded transition-colors"
              >
                Approve
              </button>
              <button
                onClick={() => onModify(req.id)}
                className="flex-1 text-[9px] font-mono text-[#64748b] bg-[#F8FAFC] hover:bg-[#E2E8F0] border border-[#E2E8F0] px-2 py-1 rounded transition-colors"
              >
                Modify
              </button>
              <button
                onClick={() => onDismiss(req.id)}
                className="flex-1 text-[9px] font-mono text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-2 py-1 rounded transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── System Ledger ────────────────────────────────────────────────────────────

const EVENT_STYLE: Record<LedgerEvent['type'], { color: string; label: string; dot: string }> = {
  observation: { color: 'text-[#475569]', label: 'OBS',  dot: 'bg-[#94a3b8]' },
  action:      { color: 'text-[#000099]', label: 'ACT',  dot: 'bg-[#000099]' },
  outcome:     { color: 'text-[#003314]', label: 'OUT',  dot: 'bg-emerald-600' },
  user:        { color: 'text-[#7c3aed]', label: 'USER', dot: 'bg-[#7c3aed]' },
  background:  { color: 'text-[#94a3b8]', label: 'BG',   dot: 'bg-[#cbd5e1]' },
}

function SystemLedger({ events }: { events: LedgerEvent[] }) {
  const seenRef = useRef<Set<string>>(new Set())
  const filtered = events.filter(e => e.type !== 'background').slice(0, 7)

  return (
    <div className="flex flex-col">
      <div className="px-4 py-2 space-y-1.5">
        {filtered.length === 0 && (
          <p className="text-[11px] font-mono text-[#94a3b8] italic">No events yet.</p>
        )}
        {filtered.map(ev => {
          const isNew = !seenRef.current.has(ev.id)
          if (isNew) seenRef.current.add(ev.id)
          const s = EVENT_STYLE[ev.type]
          return (
            <div key={ev.id} className={`flex gap-2 ${isNew ? 'ledger-entry' : ''}`}>
              <div className="flex flex-col items-center gap-0.5 flex-shrink-0 pt-0.5">
                <span className={`w-1 h-1 rounded-full flex-shrink-0 ${s.dot}`} />
              </div>
              <div className="min-w-0">
                <div className="flex items-baseline gap-1.5 mb-0.5">
                  <span className={`text-[9px] font-mono font-bold tracking-wider ${s.color}`}>{s.label}</span>
                  <span className="text-[9px] font-mono text-[#cbd5e1]">
                    {new Date(ev.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                </div>
                <p className={`text-[10px] font-mono leading-snug ${s.color}`}>{ev.message}</p>
              </div>
            </div>
          )
        })}
      </div>
      {/* Legend */}
      <div className="flex items-center gap-3 px-4 py-2 border-t border-[#F1F5F9] flex-shrink-0">
        {[
          { label: 'OBS',  color: '#94a3b8' },
          { label: 'ACT',  color: '#000099' },
          { label: 'OUT',  color: '#16a34a' },
          { label: 'USER', color: '#7c3aed' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: item.color }} />
            <span className="text-[8px] font-mono text-[#94a3b8]">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Deploy Action ────────────────────────────────────────────────────────────

function DeployAction({ onAction }: { onAction: (type: 'irrigation' | 'nutrient' | 'scan', sector?: string) => void }) {
  const [sector, setSector] = useState('A1')
  const [feedback, setFeedback] = useState('')

  const fire = (type: 'irrigation' | 'nutrient' | 'scan') => {
    onAction(type, type === 'scan' ? undefined : sector)
    setFeedback(`${type === 'irrigation' ? 'Irrigation' : type === 'nutrient' ? 'Nutrient correction' : 'Field scan'} dispatched.`)
    setTimeout(() => setFeedback(''), 3000)
  }

  return (
    <div className="px-4 py-3 space-y-2">
      <div className="flex items-center gap-2">
        <label className="text-[9px] font-mono text-[#94a3b8] flex-shrink-0">Sector</label>
        <input
          type="text"
          value={sector}
          onChange={e => setSector(e.target.value.toUpperCase())}
          className="flex-1 text-[10px] font-mono bg-[#F8FAFC] border border-[#E2E8F0] rounded px-2 py-1 text-[#1e293b] outline-none focus:border-[#000099] transition-colors"
          placeholder="A1"
          maxLength={3}
        />
      </div>
      <div className="flex gap-1.5">
        <button onClick={() => fire('irrigation')}
          className="flex-1 text-[9px] font-mono text-[#000099] bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-1.5 rounded transition-colors">
          Irrigate
        </button>
        <button onClick={() => fire('nutrient')}
          className="flex-1 text-[9px] font-mono text-[#003314] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-1.5 rounded transition-colors">
          Nutrients
        </button>
        <button onClick={() => fire('scan')}
          className="flex-1 text-[9px] font-mono text-[#475569] bg-[#F8FAFC] hover:bg-[#E2E8F0] border border-[#E2E8F0] px-2 py-1.5 rounded transition-colors">
          Scan
        </button>
      </div>
      {feedback && (
        <p className="text-[9px] font-mono text-emerald-600">{feedback}</p>
      )}
    </div>
  )
}

// ─── Ask Demetra ──────────────────────────────────────────────────────────────

type Message = { query: string; response: string }

function AskDemetra({ state }: { state: SystemState }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput]       = useState('')
  const [thinking, setThinking] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const submit = useCallback(() => {
    const q = input.trim()
    if (!q || thinking) return
    setInput('')
    setThinking(true)
    setTimeout(() => {
      const response = queryDemetra(q, state)
      setMessages(prev => [...prev.slice(-1), { query: q, response }])
      setThinking(false)
    }, 900 + Math.random() * 600)
  }, [input, thinking, state])

  const onKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') submit() }

  return (
    <div className="flex-shrink-0 flex flex-col border-t border-[#E2E8F0]" style={{ maxHeight: 160 }}>
      <div className="px-4 pt-2 pb-1 flex-shrink-0">
        <div className="text-[9px] font-mono tracking-widest text-[#94a3b8] uppercase">Ask Demetra</div>
      </div>

      {messages.length > 0 && (
        <div className="flex-1 overflow-y-auto px-4 pb-1 space-y-2 min-h-0">
          {messages.map((m, i) => (
            <div key={i} className="space-y-1">
              <div className="flex items-start gap-1.5">
                <span className="text-[9px] font-mono text-[#94a3b8] mt-0.5 flex-shrink-0">You</span>
                <p className="text-[10px] font-mono text-[#334155] leading-snug">{m.query}</p>
              </div>
              <div className="flex items-start gap-1.5">
                <span className="text-[9px] font-mono text-[#000099] mt-0.5 flex-shrink-0">AI</span>
                <p className="text-[10px] font-mono text-[#1e293b] leading-snug">{m.response}</p>
              </div>
            </div>
          ))}
          {thinking && (
            <div className="flex items-center gap-2 pl-6">
              <div className="flex gap-0.5">
                {[0, 1, 2].map(i => (
                  <span key={i} className="w-1 h-1 rounded-full bg-[#000099] animate-bounce"
                    style={{ animationDelay: `${i * 120}ms` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>
      )}

      <div className="px-3 pb-3 pt-1 flex-shrink-0">
        <div className="flex items-center gap-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 focus-within:border-[#000099] transition-colors">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Query field intelligence…"
            disabled={thinking}
            className="flex-1 text-[11px] font-mono bg-transparent outline-none text-[#1e293b] placeholder-[#CBD5E1] min-w-0"
          />
          <button
            onClick={submit}
            disabled={!input.trim() || thinking}
            className="text-[10px] font-mono text-[#000099] disabled:text-[#CBD5E1] hover:text-[#000066] transition-colors flex-shrink-0"
          >
            {thinking ? '…' : '↵'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────

type Props = {
  state: SystemState
  processing: boolean
  width: number
  onSwitchPlan: (planId: string) => void
  onApproveRequest:    (id: string) => void
  onDismissRequest:    (id: string) => void
  onModifyRequest:     (id: string) => void
  onPauseIntervention: (id: string) => void
  onCancelIntervention:(id: string) => void
  onManualAction: (type: 'irrigation' | 'nutrient' | 'scan', sector?: string) => void
}

// ─── Panel shell ──────────────────────────────────────────────────────────────

export default function AIOperationsPanel({
  state, processing, width, onSwitchPlan,
  onApproveRequest, onDismissRequest, onModifyRequest,
  onPauseIntervention, onCancelIntervention, onManualAction,
}: Props) {
  return (
    <div className="flex-shrink-0 flex flex-col h-full border-l border-[#E2E8F0] bg-white overflow-hidden" style={{ width }}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[9px] tracking-[0.2em] font-mono text-[#94a3b8] uppercase">
              AI Operations
            </div>
            <div className="text-[12px] font-semibold text-[#000099] leading-tight mt-0.5">
              Demetra Intelligence
            </div>
          </div>
          {processing && (
            <span className="text-[9px] font-mono text-[#94a3b8] animate-pulse">● PROCESSING</span>
          )}
        </div>
      </div>

      {/* Plan Selector */}
      <PlanSelector activePlanId={state.activePlanId} onSwitch={onSwitchPlan} />

      {/* System Status */}
      <SystemStatus state={state} />

      {/* Active Recommendation — PRIMARY */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] flex-shrink-0">
        <ActiveRecommendation
          rec={state.activeRecommendation}
          processing={processing}
          activePlanId={state.activePlanId}
        />
      </div>

      {/* Active Interventions — compact */}
      <ActiveInterventions
        interventions={state.pendingInterventions}
        onPause={onPauseIntervention}
        onCancel={onCancelIntervention}
        activePlanId={state.activePlanId}
      />

      {/* Scrollable collapsible sections */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <Section title="Requests Queue" badge={state.pendingRequests.length}>
          <RequestsQueue
            requests={state.pendingRequests}
            onApprove={onApproveRequest}
            onModify={onModifyRequest}
            onDismiss={onDismissRequest}
          />
        </Section>
        <Section title="System Ledger">
          <SystemLedger events={state.ledger} />
        </Section>
        <Section title="Deploy Action" defaultOpen={false}>
          <DeployAction onAction={onManualAction} />
        </Section>
      </div>

      {/* Ask Demetra — pinned bottom */}
      <AskDemetra state={state} />
    </div>
  )
}
