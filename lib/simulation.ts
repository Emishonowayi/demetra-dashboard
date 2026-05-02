import type { Plot, YieldData, LedgerEvent, Hardware, SystemState } from './types'

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min
}

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val))
}

const SECTOR_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']

function randomSector() {
  const row = SECTOR_ROWS[Math.floor(Math.random() * 10)]
  const col = Math.floor(Math.random() * 10) + 1
  return `${row}${col}`
}

const LEDGER_TEMPLATES: Record<LedgerEvent['type'], string[]> = {
  irrigation: [
    'Irrigation adjusted in Sector {s}',
    'Water delivery optimized for Sector {s}',
    'Drip system recalibrated in Sector {s}',
    'Subsurface irrigation protocol updated in Sector {s}',
  ],
  nutrient: [
    'Nutrient balance optimized in Sector {s}',
    'NPK correction applied to Sector {s}',
    'Fertilizer dosing recalculated for Sector {s}',
    'Micronutrient deficiency resolved in Sector {s}',
  ],
  alert: [
    'Anomaly detected in Sector {s}',
    'Soil stress warning flagged in Sector {s}',
    'pH deviation detected in Sector {s}',
    'Moisture anomaly observed in Sector {s}',
  ],
  system: [
    'Drone scan complete — 100 plots analyzed',
    'Neural model retrained on latest field data',
    'System self-check passed. All modules nominal.',
    'Satellite imagery ingested. Canopy analysis updated.',
    'AI decision engine cycling — no interventions required.',
  ],
}

function generateLedgerEvent(): LedgerEvent {
  const types = Object.keys(LEDGER_TEMPLATES) as LedgerEvent['type'][]
  const type = types[Math.floor(Math.random() * types.length)]
  const templates = LEDGER_TEMPLATES[type]
  const template = templates[Math.floor(Math.random() * templates.length)]
  const message = template.replace('{s}', randomSector())
  return {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    type,
    message,
  }
}

export function initSimulation(): SystemState {
  const plots: Plot[] = []
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      const health = rand(70, 95)
      const moisture = rand(30, 60)
      const ph = rand(6.0, 7.5)
      plots.push({
        id: `${x}-${y}`,
        x, y, health, moisture, ph,
        npk: { n: rand(20, 80), p: rand(20, 80), k: rand(20, 80) },
        status: health < 75 ? 'warning' : 'healthy',
      })
    }
  }

  const avgHealth = plots.reduce((s, p) => s + p.health, 0) / 100
  const avgMoisture = plots.reduce((s, p) => s + p.moisture, 0) / 100
  const baseYield = avgHealth * 0.7 + avgMoisture * 0.3

  // Pre-populate 12 historical ticks so the chart looks alive from the start
  const history = Array.from({ length: 12 }, (_, i) => ({
    tick: i - 11,
    current: clamp(baseYield + rand(-4, 4), 50, 95),
    historical: clamp(baseYield * rand(0.86, 0.92) + rand(-2, 2), 45, 90),
  }))

  return {
    plots,
    yieldData: {
      currentYield: baseYield * rand(0.93, 0.98),
      projectedYield: baseYield,
      confidence: rand(0.92, 0.98),
      history,
    },
    ledger: [
      {
        id: 'init-boot',
        timestamp: new Date().toISOString(),
        type: 'system',
        message: 'Demetra Intelligence Command initialized. All systems nominal.',
      },
    ],
    hardware: { sensorStatus: 'online', droneStatus: 'active' },
    tick: 0,
  }
}

export function stepSimulation(state: SystemState): SystemState {
  const tick = state.tick + 1
  const plots = [...state.plots]

  // Update 5–10 random plots
  const updateCount = 5 + Math.floor(Math.random() * 6)
  const indices = new Set<number>()
  while (indices.size < updateCount) {
    indices.add(Math.floor(Math.random() * 100))
  }

  for (const i of indices) {
    const p = { ...plots[i] }
    p.moisture = clamp(p.moisture + rand(-3, 3), 10, 100)
    p.health = clamp(p.health + rand(-2, 2), 0, 100)
    p.ph = clamp(p.ph + rand(-0.2, 0.2), 4.5, 9.0)
    p.npk = {
      n: clamp(p.npk.n + rand(-3, 3), 0, 100),
      p: clamp(p.npk.p + rand(-3, 3), 0, 100),
      k: clamp(p.npk.k + rand(-3, 3), 0, 100),
    }
    p.status = p.health < 75 ? 'warning' : 'healthy'
    plots[i] = p
  }

  const avgHealth = plots.reduce((s, p) => s + p.health, 0) / 100
  const avgMoisture = plots.reduce((s, p) => s + p.moisture, 0) / 100
  const projectedYield = avgHealth * 0.7 + avgMoisture * 0.3
  const confidence = rand(0.92, 0.98)

  const prevHistory = state.yieldData.history
  const prevHistorical = prevHistory[prevHistory.length - 1]?.historical ?? projectedYield * 0.9
  const history = [
    ...prevHistory.slice(-23),
    {
      tick,
      current: projectedYield,
      historical: clamp(prevHistorical + rand(-1, 1), 45, 90),
    },
  ]

  // 20% chance to generate a ledger event
  const ledger = [...state.ledger]
  if (Math.random() < 0.2) {
    ledger.unshift(generateLedgerEvent())
    if (ledger.length > 60) ledger.pop()
  }

  // Occasional hardware state drift
  let hardware = { ...state.hardware }
  if (Math.random() < 0.06) {
    const s: Hardware['sensorStatus'][] = ['online', 'online', 'delayed', 'offline']
    hardware.sensorStatus = s[Math.floor(Math.random() * s.length)]
  }
  if (Math.random() < 0.06) {
    const d: Hardware['droneStatus'][] = ['active', 'active', 'idle', 'maintenance']
    hardware.droneStatus = d[Math.floor(Math.random() * d.length)]
  }

  return {
    plots,
    yieldData: {
      currentYield: projectedYield * rand(0.93, 0.98),
      projectedYield,
      confidence,
      history,
    },
    ledger,
    hardware,
    tick,
  }
}
