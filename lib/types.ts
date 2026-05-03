export type CropType = 'Tomato' | 'Lettuce' | 'Pepper'
export type AutonomyTier = 'autonomous' | 'approval_required' | 'escalated'
export type SystemMode = 'auto' | 'advisory' | 'manual'

export type Plan = {
  id: string
  name: string
  objective: string
  progress: number
  status: 'active' | 'paused'
}

export type Plot = {
  id: string
  x: number
  y: number
  health: number
  moisture: number
  ph: number
  npk: { n: number; p: number; k: number }
  status: 'healthy' | 'warning' | 'critical'
  lastUpdated: number
  cropType: CropType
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
  type: 'observation' | 'action' | 'outcome' | 'user' | 'background'
  message: string
}

export type Recommendation = {
  id: string
  message: string
  priority: 'low' | 'medium' | 'high'
  targetPlots: string[]
  impact: string
  tick: number
  confidence: number
  reasoning: string[]
  autonomyTier: AutonomyTier
  planId?: string
}

export type PendingRequest = {
  id: string
  message: string
  sector: string
  priority: 'low' | 'medium' | 'high' | 'critical'
  expiresAt: number
  recommendationId: string
  type: 'irrigation' | 'nutrient'
  fallbackMessage: string
  autonomyTier: AutonomyTier
  targetPlots: string[]
  planId?: string
}

export type PendingIntervention = {
  id: string
  targetIds: string[]
  type: 'irrigation' | 'nutrient'
  ticksRemaining: number
  sector: string
  recommendationId: string
  paused: boolean
  planId?: string
}

export type Drone = {
  id: string
  name: string
  status: 'scanning' | 'idle' | 'maintenance'
}

export type Hardware = {
  sensorStatus: 'online' | 'delayed' | 'offline'
  droneFleet: Drone[]
}

export type SystemState = {
  plots: Plot[]
  yieldData: YieldData
  ledger: LedgerEvent[]
  hardware: Hardware
  tick: number
  recommendations: Recommendation[]
  pendingInterventions: PendingIntervention[]
  activeRecommendation: Recommendation | null
  pendingRequests: PendingRequest[]
  activePlanId: string
}

export type ActiveTab = 'overview' | 'field' | 'soil' | 'yield' | 'hardware'
