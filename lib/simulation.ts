import type {
  Plot, CropType, YieldData, LedgerEvent, Hardware, SystemState,
  Recommendation, PendingIntervention, PendingRequest, Drone, AutonomyTier, Plan,
} from './types'

export const PLANS: Plan[] = [
  { id: 'tomato-opt',  name: 'Tomato Optimization',  objective: 'Increase fruit water retention',             progress: 43, status: 'active' },
  { id: 'yield-max',   name: 'Yield Maximization',    objective: 'Maximise harvest output across all sectors', progress: 61, status: 'active' },
  { id: 'water-cons',  name: 'Water Conservation',    objective: 'Reduce irrigation usage by 20%',            progress: 28, status: 'active' },
]

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min
}

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val))
}

const SECTOR_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
const CROP_TYPES: CropType[] = ['Tomato', 'Tomato', 'Tomato', 'Lettuce', 'Lettuce', 'Pepper']

function sectorLabel(x: number, y: number) {
  return `${SECTOR_ROWS[y]}${x + 1}`
}

function plotStatus(health: number): Plot['status'] {
  if (health < 50) return 'critical'
  if (health < 75) return 'warning'
  return 'healthy'
}

function makePlot(x: number, y: number, tick = 0): Plot {
  const health = rand(74, 95)
  const moisture = rand(35, 65)
  const ph = rand(6.0, 7.5)
  return {
    id: `${x}-${y}`,
    x, y, health, moisture, ph,
    npk: { n: rand(22, 78), p: rand(22, 78), k: rand(22, 78) },
    status: plotStatus(health),
    lastUpdated: tick,
    cropType: CROP_TYPES[Math.floor(Math.random() * CROP_TYPES.length)],
  }
}

function applyCluster(
  plots: Plot[],
  cx: number,
  cy: number,
  type: 'drought' | 'disease',
  intensity: number,
  tick: number,
): Plot[] {
  return plots.map(p => {
    if (Math.abs(p.x - cx) > 1 || Math.abs(p.y - cy) > 1) return p
    const updated = { ...p }
    if (type === 'drought') {
      updated.moisture = clamp(p.moisture - rand(intensity * 0.6, intensity), 5, 100)
      updated.health   = clamp(p.health   - rand(intensity * 0.3, intensity * 0.6), 0, 100)
    } else {
      updated.health   = clamp(p.health   - rand(intensity * 0.5, intensity), 0, 100)
      updated.ph       = clamp(p.ph       + rand(-0.3, 0.3), 4.5, 9.0)
    }
    updated.status = plotStatus(updated.health)
    updated.lastUpdated = tick
    return updated
  })
}

const INITIAL_CLUSTERS: { cx: number; cy: number; type: 'drought' | 'disease' }[] = [
  { cx: 3, cy: 2, type: 'drought' },
  { cx: 7, cy: 6, type: 'disease' },
]

export function initSimulation(): SystemState {
  let plots: Plot[] = []
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      plots.push(makePlot(x, y, 0))
    }
  }

  for (const c of INITIAL_CLUSTERS) {
    plots = applyCluster(plots, c.cx, c.cy, c.type, 14, 0)
  }

  const avgHealth   = plots.reduce((s, p) => s + p.health, 0) / 100
  const avgMoisture = plots.reduce((s, p) => s + p.moisture, 0) / 100
  const baseYield   = avgHealth * 0.7 + avgMoisture * 0.3

  const history = Array.from({ length: 12 }, (_, i) => ({
    tick: i - 11,
    current:    clamp(baseYield + rand(-3, 3), 45, 95),
    historical: clamp(baseYield * rand(0.87, 0.93) + rand(-2, 2), 40, 90),
  }))

  return {
    plots,
    yieldData: {
      currentYield: baseYield * rand(0.93, 0.98),
      projectedYield: baseYield,
      confidence: 0.94,
      history,
    },
    ledger: [
      {
        id: 'init-boot',
        timestamp: new Date().toISOString(),
        type: 'observation',
        message: 'Demetra Intelligence Command initialized. Field scan in progress.',
      },
    ],
    hardware: {
      sensorStatus: 'online',
      droneFleet: [
        { id: 'drone-a', name: 'Drone A', status: 'scanning' },
        { id: 'drone-b', name: 'Drone B', status: 'idle' },
        { id: 'drone-c', name: 'Drone C', status: 'maintenance' },
      ],
    },
    tick: 0,
    recommendations: [],
    pendingInterventions: [],
    pendingRequests: [],
    activeRecommendation: null,
    activePlanId: 'tomato-opt',
  }
}

// ─── Decision engine helpers ─────────────────────────────────────────────────

function worstPlotInArea(plots: Plot[], cx: number, cy: number): Plot | null {
  const area = plots.filter(p => Math.abs(p.x - cx) <= 1 && Math.abs(p.y - cy) <= 1)
  if (!area.length) return null
  return area.sort((a, b) => a.health - b.health)[0]
}

function alreadyHandled(
  interventions: PendingIntervention[],
  requests: PendingRequest[],
  plotIds: string[],
): boolean {
  return (
    interventions.some(i => i.targetIds.some(id => plotIds.includes(id))) ||
    requests.some(r => r.targetPlots.some(id => plotIds.includes(id)))
  )
}

function dominantCrop(plots: Plot[], ids: string[]): CropType {
  const area = plots.filter(p => ids.includes(p.id))
  const counts: Record<CropType, number> = { Tomato: 0, Lettuce: 0, Pepper: 0 }
  for (const p of area) counts[p.cropType]++
  return (Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]) as CropType
}

function resolveAutonomyTier(
  focusPlot: Plot,
  areaIds: string[],
  criticalCount: number,
): AutonomyTier {
  if (focusPlot.health < 40 || criticalCount > 8) return 'escalated'
  if (focusPlot.status === 'critical' || areaIds.length > 4) return 'approval_required'
  return 'autonomous'
}

function requestPriority(tier: AutonomyTier, focusPlot: Plot): PendingRequest['priority'] {
  if (tier === 'escalated') return 'critical'
  if (focusPlot.status === 'critical') return 'high'
  if (focusPlot.status === 'warning') return 'medium'
  return 'low'
}

function expiryMs(priority: PendingRequest['priority']): number {
  if (priority === 'critical') return 20_000
  if (priority === 'high') return 30_000
  if (priority === 'medium') return 45_000
  return 60_000
}

// ─── Main step ───────────────────────────────────────────────────────────────

export function stepSimulation(state: SystemState): SystemState {
  const tick = state.tick + 1
  let plots = [...state.plots]
  const newLedger: LedgerEvent[] = []
  let interventions = state.pendingInterventions
    .filter(i => !i.paused)
    .map(i => ({ ...i, ticksRemaining: i.ticksRemaining - 1 }))
    .concat(state.pendingInterventions.filter(i => i.paused))
  let activeRecommendation = state.activeRecommendation
  let recommendations = [...state.recommendations]
  const pendingRequests = [...state.pendingRequests]

  // ── Step 1: Resolve matured interventions ────────────────────────────────
  const stillPending: PendingIntervention[] = []
  for (const intervention of interventions) {
    if (!intervention.paused && intervention.ticksRemaining <= 0) {
      plots = plots.map(p => {
        if (!intervention.targetIds.includes(p.id)) return p
        const updated = { ...p }
        if (intervention.type === 'irrigation') {
          updated.moisture = clamp(p.moisture + rand(12, 20), 10, 100)
          updated.health   = clamp(p.health   + rand(4,  8),  0, 100)
        } else {
          updated.health   = clamp(p.health   + rand(6, 12),  0, 100)
          updated.ph       = clamp(p.ph + (6.8 - p.ph) * 0.3, 4.5, 9.0)
        }
        updated.status = plotStatus(updated.health)
        updated.lastUpdated = tick
        return updated
      })
      const outcomeMsg = intervention.type === 'irrigation'
        ? `Moisture stabilised in Sector ${intervention.sector} after irrigation.`
        : `Soil health recovering in Sector ${intervention.sector} post-treatment.`
      newLedger.push({
        id: `outcome-${tick}-${intervention.id}`,
        timestamp: new Date().toISOString(),
        type: 'outcome',
        message: outcomeMsg,
      })
      if (activeRecommendation?.id === intervention.recommendationId) {
        activeRecommendation = null
      }
    } else {
      stillPending.push(intervention)
    }
  }
  interventions = stillPending

  // ── Step 2: Natural drift ────────────────────────────────────────────────
  plots = plots.map(p => {
    const updated = { ...p }
    updated.moisture = clamp(p.moisture + rand(-0.8, 0.8), 5, 100)
    updated.health   = clamp(p.health   + rand(-0.4, 0.4), 0, 100)
    updated.status   = plotStatus(updated.health)
    return updated
  })

  // ── Step 3: Cluster degradation ──────────────────────────────────────────
  let clusterEvent: { cx: number; cy: number; type: 'drought' | 'disease' } | null = null
  if (Math.random() < 0.4) {
    const cx   = Math.floor(rand(1, 9))
    const cy   = Math.floor(rand(1, 9))
    const type = Math.random() < 0.55 ? 'drought' : 'disease'
    plots = applyCluster(plots, cx, cy, type, 5 + rand(0, 4), tick)
    clusterEvent = { cx, cy, type }
  }

  // ── Step 4: Decision engine ──────────────────────────────────────────────
  const criticalPlots = plots.filter(p => p.status === 'critical')
  const warningPlots  = plots.filter(p => p.status === 'warning')

  const activePlan = PLANS.find(p => p.id === state.activePlanId) ?? PLANS[0]

  if ((criticalPlots.length > 0 || warningPlots.length > 3) && Math.random() < 0.55) {
    const focusPlot = clusterEvent
      ? worstPlotInArea(plots, clusterEvent.cx, clusterEvent.cy)
      : [...criticalPlots, ...warningPlots].sort((a, b) => a.health - b.health)[0]

    if (focusPlot) {
      const areaIds = plots
        .filter(p => Math.abs(p.x - focusPlot.x) <= 1 && Math.abs(p.y - focusPlot.y) <= 1)
        .map(p => p.id)
      const sector = sectorLabel(focusPlot.x, focusPlot.y)

      if (!alreadyHandled(interventions, pendingRequests, areaIds)) {
        const isDrought   = focusPlot.moisture < 28 || clusterEvent?.type === 'drought'
        const scanningDrones = state.hardware.droneFleet.filter(d => d.status === 'scanning').length
        const interventionDelay = Math.max(1, 3 - scanningDrones)
        const crop        = dominantCrop(plots, areaIds)
        const pct         = Math.floor(rand(10, 22))
        const yieldDrop   = (areaIds.length * 0.12 + rand(0.2, 1.8)).toFixed(1)
        const confidence  = clamp(rand(0.78, 0.96) + scanningDrones * 0.012, 0.70, 0.99)
        const autonomyTier = resolveAutonomyTier(focusPlot, areaIds, criticalPlots.length)
        const priority    = focusPlot.status === 'critical' ? 'high' : 'medium'
        const moisture    = focusPlot.moisture.toFixed(0)

        const message = isDrought
          ? `Plan Adjustment [${activePlan.name}]: Increasing irrigation in Sector ${sector} — ${crop} moisture at ${moisture}%.`
          : `Plan Adjustment [${activePlan.name}]: Nutrient correction in Sector ${sector} — ${crop} health declining.`

        const reasoning = isDrought
          ? [
              `Moisture at ${moisture}% — below 30% threshold`,
              `${areaIds.length} plot${areaIds.length !== 1 ? 's' : ''} affected in cluster`,
              `${(confidence * 100).toFixed(0)}% confidence via ${scanningDrones} drone feed${scanningDrones !== 1 ? 's' : ''}`,
            ]
          : [
              `Health at ${focusPlot.health.toFixed(0)}% — degradation spreading`,
              `pH deviation ${Math.abs(focusPlot.ph - 6.8).toFixed(2)} from optimal 6.8`,
              `NPK imbalance across ${areaIds.length} plot${areaIds.length !== 1 ? 's' : ''}`,
            ]

        const recommendation: Recommendation = {
          id: `rec-${tick}`,
          message,
          priority,
          targetPlots: areaIds,
          impact: `↓${yieldDrop}% yield projection if untreated`,
          tick,
          confidence,
          reasoning,
          autonomyTier,
          planId: state.activePlanId,
        }
        recommendations = [recommendation, ...recommendations.slice(0, 4)]
        activeRecommendation = recommendation

        newLedger.push({
          id: `obs-${tick}`,
          timestamp: new Date().toISOString(),
          type: 'observation',
          message: isDrought
            ? `Moisture deficit detected in Sector ${sector}. ${warningPlots.length + criticalPlots.length} plots affected.`
            : `Soil health anomaly in Sector ${sector}. Degradation spreading.`,
        })

        if (autonomyTier === 'autonomous') {
          newLedger.push({
            id: `act-${tick}`,
            timestamp: new Date().toISOString(),
            type: 'action',
            message: `AUTO-EXECUTE: ${isDrought ? `Irrigation` : `Nutrient correction`} deployed to Sector ${sector}. ETA ${interventionDelay} cycle(s).`,
          })
          interventions.push({
            id: `int-${tick}`,
            targetIds: areaIds,
            type: isDrought ? 'irrigation' : 'nutrient',
            ticksRemaining: interventionDelay,
            sector,
            recommendationId: recommendation.id,
            paused: false,
            planId: state.activePlanId,
          })
        } else if (pendingRequests.length < 2) {
          const reqPriority = requestPriority(autonomyTier, focusPlot)
          const fallbackMsg = isDrought
            ? `Safe fallback: minimal irrigation (50% capacity) deployed to Sector ${sector}.`
            : `Safe fallback: baseline nutrient stabilisation applied to Sector ${sector}.`
          pendingRequests.push({
            id: `req-${tick}`,
            message,
            sector,
            priority: reqPriority,
            expiresAt: Date.now() + expiryMs(reqPriority),
            recommendationId: recommendation.id,
            type: isDrought ? 'irrigation' : 'nutrient',
            fallbackMessage: fallbackMsg,
            autonomyTier,
            targetPlots: areaIds,
            planId: state.activePlanId,
          })
          newLedger.push({
            id: `req-obs-${tick}`,
            timestamp: new Date().toISOString(),
            type: 'action',
            message: `${autonomyTier === 'escalated' ? '⚠ ESCALATED' : 'APPROVAL REQUIRED'}: ${message} Awaiting authorisation.`,
          })
        }
      }
    }
  }

  // ── Step 4b: Background activity ─────────────────────────────────────────
  if (Math.random() < 0.7) {
    const randomSector = sectorLabel(Math.floor(rand(0, 10)), Math.floor(rand(0, 10)))
    const scanningCount = state.hardware.droneFleet.filter(d => d.status === 'scanning').length
    const s = scanningCount !== 1 ? 's' : ''
    const n = Math.floor(rand(80, 240))
    const bgMessages = [
      `Background: moisture sensors nominal — ${n} readings processed.`,
      `Background: pH trending stable — minor drift in Sector ${randomSector} within range.`,
      `Background: drone telemetry updated — ${scanningCount} unit${s} active.`,
      `Background: nutrient uptake model recalculated for ${activePlan.name}.`,
      `Background: irrigation micro-adjustment applied autonomously to Sector ${randomSector}.`,
      `Background: soil temperature nominal — no anomalies detected.`,
    ]
    newLedger.push({
      id: `bg-${tick}`,
      timestamp: new Date().toISOString(),
      type: 'background',
      message: bgMessages[tick % 6],
    })
  }

  recommendations = recommendations.filter(r => tick - r.tick < 6)

  // ── Step 5: Yield calculation ─────────────────────────────────────────────
  const alertCount    = plots.filter(p => p.status !== 'healthy').length
  const avgHealth     = plots.reduce((s, p) => s + p.health, 0) / 100
  const avgMoisture   = plots.reduce((s, p) => s + p.moisture, 0) / 100
  const alertPenalty  = alertCount * 0.12
  const hasRecovery   = newLedger.some(e => e.type === 'outcome')
  const recoveryBoost = hasRecovery ? rand(1, 3) : 0
  const projectedYield = clamp(avgHealth * 0.7 + avgMoisture * 0.3 - alertPenalty + recoveryBoost + rand(-1, 1), 40, 95)

  const scanningCount = state.hardware.droneFleet.filter(d => d.status === 'scanning').length
  const confidence    = clamp(rand(0.90, 0.96) + scanningCount * 0.012, 0.88, 0.99)

  const prevHistory = state.yieldData.history
  const lastHistorical = prevHistory[prevHistory.length - 1]?.historical ?? projectedYield * 0.9
  const history = [
    ...prevHistory.slice(-23),
    {
      tick,
      current:    projectedYield,
      historical: clamp(lastHistorical + rand(-0.8, 0.8), 40, 90),
    },
  ]

  // ── Step 6: Hardware drift ────────────────────────────────────────────────
  const droneStatuses: Drone['status'][] = ['scanning', 'scanning', 'idle', 'maintenance']
  const droneFleet = state.hardware.droneFleet.map(d => {
    if (Math.random() < 0.08) {
      return { ...d, status: droneStatuses[Math.floor(Math.random() * droneStatuses.length)] }
    }
    return d
  })

  const sensorStatuses: Hardware['sensorStatus'][] = ['online', 'online', 'online', 'delayed', 'offline']
  const sensorStatus = Math.random() < 0.06
    ? sensorStatuses[Math.floor(Math.random() * sensorStatuses.length)]
    : state.hardware.sensorStatus

  // ── Step 7: Assemble ─────────────────────────────────────────────────────
  const ledger = [...newLedger.reverse(), ...state.ledger].slice(0, 80)

  return {
    plots,
    yieldData: {
      currentYield: projectedYield * rand(0.93, 0.98),
      projectedYield,
      confidence,
      history,
    },
    ledger,
    hardware: { sensorStatus, droneFleet },
    tick,
    recommendations,
    pendingInterventions: interventions,
    pendingRequests,
    activeRecommendation,
    activePlanId: state.activePlanId,
  }
}
