export type Plot = {
  id: string
  x: number
  y: number
  health: number
  moisture: number
  ph: number
  npk: { n: number; p: number; k: number }
  status: 'healthy' | 'warning'
}

export type YieldPoint = {
  tick: number
  current: number
  historical: number
}

export type YieldData = {
  currentYield: number
  projectedYield: number
  confidence: number
  history: YieldPoint[]
}

export type LedgerEvent = {
  id: string
  timestamp: string
  type: 'irrigation' | 'nutrient' | 'alert' | 'system'
  message: string
}

export type Hardware = {
  sensorStatus: 'online' | 'delayed' | 'offline'
  droneStatus: 'active' | 'idle' | 'maintenance'
}

export type SystemState = {
  plots: Plot[]
  yieldData: YieldData
  ledger: LedgerEvent[]
  hardware: Hardware
  tick: number
}

export type ActiveTab = 'overview' | 'field' | 'soil' | 'yield' | 'hardware'
