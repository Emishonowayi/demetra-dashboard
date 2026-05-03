'use client'
import { useState, useEffect, useCallback, useRef } from 'react'
import { initSimulation, stepSimulation, PLANS } from '@/lib/simulation'
import type { SystemState, ActiveTab, LedgerEvent, PendingIntervention } from '@/lib/types'
import LeftNav from './LeftNav'
import CenterPanel from './CenterPanel'
import AIOperationsPanel from './AIOperationsPanel'

const TICK_MS   = 5000
const MIN_WIDTH = 260
const MAX_WIDTH = 560
const DEF_WIDTH = 360

export default function Dashboard() {
  const [state, setState]           = useState<SystemState>(() => initSimulation())
  const [tab, setTab]               = useState<ActiveTab>('overview')
  const [processing, setProcessing] = useState(false)
  const [panelWidth, setPanelWidth] = useState(DEF_WIDTH)
  const dragging = useRef(false)

  const tick = useCallback(() => {
    setProcessing(true)
    setState(prev => stepSimulation(prev))
    setTimeout(() => setProcessing(false), 900)
  }, [])

  // Main simulation loop
  useEffect(() => {
    const id = setInterval(tick, TICK_MS)
    return () => clearInterval(id)
  }, [tick])

  // Request expiry timer — runs every second, fires fallback when time is up
  useEffect(() => {
    const id = setInterval(() => {
      setState(prev => {
        const now = Date.now()
        const expired = prev.pendingRequests.filter(r => now >= r.expiresAt)
        if (expired.length === 0) return prev

        const remaining = prev.pendingRequests.filter(r => now < r.expiresAt)
        const newInterventions: PendingIntervention[] = expired.map(r => ({
          id: `int-fallback-${r.id}`,
          targetIds: r.targetPlots,
          type: r.type,
          ticksRemaining: 2,
          sector: r.sector,
          recommendationId: r.recommendationId,
          paused: false,
        }))
        const newEvents: LedgerEvent[] = expired.map(r => ({
          id: `fallback-${r.id}-${now}`,
          timestamp: new Date().toISOString(),
          type: 'action' as const,
          message: `FALLBACK: ${r.fallbackMessage}`,
        }))

        return {
          ...prev,
          pendingRequests: remaining,
          pendingInterventions: [...prev.pendingInterventions, ...newInterventions],
          ledger: [...newEvents, ...prev.ledger].slice(0, 80),
        }
      })
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const handleSwitchPlan = useCallback((planId: string) => {
    setState(prev => ({
      ...prev,
      activePlanId: planId,
      ledger: [{
        id: `plan-switch-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'user' as const,
        message: `USER SWITCHED PLAN: ${PLANS.find(p => p.id === planId)?.name ?? planId} now active.`,
      }, ...prev.ledger].slice(0, 80),
    }))
  }, [])

  const handleApproveRequest = useCallback((requestId: string) => {
    setState(prev => {
      const req = prev.pendingRequests.find(r => r.id === requestId)
      if (!req) return prev
      const newIntervention: PendingIntervention = {
        id: `int-approved-${req.id}`,
        targetIds: req.targetPlots,
        type: req.type,
        ticksRemaining: 2,
        sector: req.sector,
        recommendationId: req.recommendationId,
        paused: false,
      }
      const event: LedgerEvent = {
        id: `user-approve-${req.id}`,
        timestamp: new Date().toISOString(),
        type: 'user',
        message: `USER APPROVED: ${req.message}`,
      }
      return {
        ...prev,
        pendingRequests: prev.pendingRequests.filter(r => r.id !== requestId),
        pendingInterventions: [...prev.pendingInterventions, newIntervention],
        ledger: [event, ...prev.ledger].slice(0, 80),
      }
    })
  }, [])

  const handleDismissRequest = useCallback((requestId: string) => {
    setState(prev => {
      const req = prev.pendingRequests.find(r => r.id === requestId)
      if (!req) return prev
      const event: LedgerEvent = {
        id: `user-dismiss-${req.id}`,
        timestamp: new Date().toISOString(),
        type: 'user',
        message: `USER DISMISSED: ${req.message} — No action taken.`,
      }
      return {
        ...prev,
        pendingRequests: prev.pendingRequests.filter(r => r.id !== requestId),
        ledger: [event, ...prev.ledger].slice(0, 80),
      }
    })
  }, [])

  const handleModifyRequest = useCallback((requestId: string) => {
    setState(prev => {
      const req = prev.pendingRequests.find(r => r.id === requestId)
      if (!req) return prev
      // Extend expiry by 20s as a simple modify interaction
      const event: LedgerEvent = {
        id: `user-modify-${req.id}`,
        timestamp: new Date().toISOString(),
        type: 'user',
        message: `USER MODIFIED: ${req.message} — Parameters adjusted, timer extended.`,
      }
      return {
        ...prev,
        pendingRequests: prev.pendingRequests.map(r =>
          r.id === requestId ? { ...r, expiresAt: r.expiresAt + 20_000 } : r
        ),
        ledger: [event, ...prev.ledger].slice(0, 80),
      }
    })
  }, [])

  const handlePauseIntervention = useCallback((interventionId: string) => {
    setState(prev => {
      const intervention = prev.pendingInterventions.find(i => i.id === interventionId)
      if (!intervention) return prev
      const newPaused = !intervention.paused
      const event: LedgerEvent = {
        id: `user-pause-${interventionId}-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'user',
        message: `USER ${newPaused ? 'PAUSED' : 'RESUMED'}: ${intervention.type === 'irrigation' ? 'Irrigation' : 'Nutrient correction'} in Sector ${intervention.sector}.`,
      }
      return {
        ...prev,
        pendingInterventions: prev.pendingInterventions.map(i =>
          i.id === interventionId ? { ...i, paused: newPaused } : i
        ),
        ledger: [event, ...prev.ledger].slice(0, 80),
      }
    })
  }, [])

  const handleCancelIntervention = useCallback((interventionId: string) => {
    setState(prev => {
      const intervention = prev.pendingInterventions.find(i => i.id === interventionId)
      if (!intervention) return prev
      const event: LedgerEvent = {
        id: `user-cancel-${interventionId}`,
        timestamp: new Date().toISOString(),
        type: 'user',
        message: `USER CANCELLED: ${intervention.type === 'irrigation' ? 'Irrigation' : 'Nutrient correction'} in Sector ${intervention.sector}.`,
      }
      return {
        ...prev,
        pendingInterventions: prev.pendingInterventions.filter(i => i.id !== interventionId),
        ledger: [event, ...prev.ledger].slice(0, 80),
      }
    })
  }, [])

  const handleManualAction = useCallback((type: 'irrigation' | 'nutrient' | 'scan', sector?: string) => {
    setState(prev => {
      const targetSector = sector ?? 'A1'
      const targetPlots = prev.plots
        .filter(p => {
          const label = `${['A','B','C','D','E','F','G','H','I','J'][p.y]}${p.x + 1}`
          return label === targetSector
        })
        .map(p => p.id)

      if (type === 'scan') {
        const event: LedgerEvent = {
          id: `manual-scan-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'user',
          message: `MANUAL ACTION: Full field scan triggered by operator.`,
        }
        return { ...prev, ledger: [event, ...prev.ledger].slice(0, 80) }
      }

      const intervention: PendingIntervention = {
        id: `manual-int-${Date.now()}`,
        targetIds: targetPlots.length > 0 ? targetPlots : [prev.plots[0].id],
        type,
        ticksRemaining: 1,
        sector: targetSector,
        recommendationId: 'manual',
        paused: false,
      }
      const event: LedgerEvent = {
        id: `manual-act-${Date.now()}`,
        timestamp: new Date().toISOString(),
        type: 'user',
        message: `MANUAL ACTION: ${type === 'irrigation' ? 'Irrigation' : 'Nutrient correction'} manually triggered for Sector ${targetSector}.`,
      }
      return {
        ...prev,
        pendingInterventions: [...prev.pendingInterventions, intervention],
        ledger: [event, ...prev.ledger].slice(0, 80),
      }
    })
  }, [])

  // Resize logic
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    dragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return
      const w = window.innerWidth - e.clientX
      setPanelWidth(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, w)))
    }
    const onUp = () => {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <LeftNav active={tab} onSelect={setTab} tick={state.tick} />
      <CenterPanel
        state={state}
        tab={tab}
        processing={processing}
      />

      {/* Drag handle */}
      <div className="w-0 flex-shrink-0 relative z-10">
        <div
          onMouseDown={onMouseDown}
          className="absolute inset-y-0 cursor-col-resize"
          style={{ left: -8, right: -8 }}
        />
      </div>

      <AIOperationsPanel
        state={state}
        processing={processing}
        width={panelWidth}
        onSwitchPlan={handleSwitchPlan}
        onApproveRequest={handleApproveRequest}
        onDismissRequest={handleDismissRequest}
        onModifyRequest={handleModifyRequest}
        onPauseIntervention={handlePauseIntervention}
        onCancelIntervention={handleCancelIntervention}
        onManualAction={handleManualAction}
      />
    </div>
  )
}
