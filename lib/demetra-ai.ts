import type { SystemState } from './types'

const SECTOR_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']

function sectorLabel(x: number, y: number) {
  return `${SECTOR_ROWS[y]}${x + 1}`
}

export function queryDemetra(query: string, state: SystemState): string {
  const q = query.toLowerCase().trim()

  const criticalPlots  = state.plots.filter(p => p.status === 'critical')
  const warningPlots   = state.plots.filter(p => p.status === 'warning')
  const healthyPlots   = state.plots.filter(p => p.status === 'healthy')
  const avgHealth      = state.plots.reduce((s, p) => s + p.health, 0) / 100
  const avgMoisture    = state.plots.reduce((s, p) => s + p.moisture, 0) / 100
  const avgPh          = state.plots.reduce((s, p) => s + p.ph, 0) / 100
  const dryPlots       = state.plots.filter(p => p.moisture < 30)
  const scanningDrones = state.hardware.droneFleet.filter(d => d.status === 'scanning').length

  // Yield / forecast
  if (/yield|forecast|projection|harvest/.test(q)) {
    const delta = state.yieldData.projectedYield - state.yieldData.currentYield
    const trend = delta > 0 ? `improving (+${delta.toFixed(1)})` : `declining (${delta.toFixed(1)})`
    const drag = criticalPlots.length > 0
      ? ` ${criticalPlots.length} critical plot(s) are imposing a ${(criticalPlots.length * 0.12).toFixed(1)}-point drag on projection.`
      : ' No critical degradation detected.'
    return `Yield index: ${state.yieldData.currentYield.toFixed(1)} current, ${state.yieldData.projectedYield.toFixed(1)} projected (CI ${(state.yieldData.confidence * 100).toFixed(0)}%). Trend is ${trend}.${drag}`
  }

  // Moisture / irrigation
  if (/moisture|drought|water|irrigat/.test(q)) {
    const active = state.pendingInterventions.filter(i => i.type === 'irrigation').length
    return `Average field moisture: ${avgMoisture.toFixed(1)}%. ${dryPlots.length} plot(s) below critical threshold (<30%). ${active} active irrigation intervention(s) in progress. ${dryPlots.length > 5 ? 'Widespread drought stress detected — fleet scanning for cluster origin.' : 'Moisture distribution within acceptable bounds.'}`
  }

  // Health / soil / nutrients / pH
  if (/health|soil|nutrient|nitrogen|phosph|potass|npk|ph/.test(q)) {
    const avgN = state.plots.reduce((s, p) => s + p.npk.n, 0) / 100
    const avgP = state.plots.reduce((s, p) => s + p.npk.p, 0) / 100
    const avgK = state.plots.reduce((s, p) => s + p.npk.k, 0) / 100
    const nutrActive = state.pendingInterventions.filter(i => i.type === 'nutrient').length
    return `Field health: ${avgHealth.toFixed(1)}% avg. pH ${avgPh.toFixed(2)}. NPK — N:${avgN.toFixed(0)} P:${avgP.toFixed(0)} K:${avgK.toFixed(0)}. Distribution: ${criticalPlots.length} critical / ${warningPlots.length} warning / ${healthyPlots.length} healthy. ${nutrActive} nutrient correction(s) deployed.`
  }

  // Status / overview / summary
  if (/status|overview|summary|system|how is/.test(q)) {
    const stable = criticalPlots.length === 0
    return `Tick ${state.tick} — system ${stable ? 'stable' : 'under stress'}. ${state.pendingInterventions.length} active intervention(s). Field health avg ${avgHealth.toFixed(1)}%, yield projected ${state.yieldData.projectedYield.toFixed(1)}. ${criticalPlots.length > 0 ? `ALERT: ${criticalPlots.length} critical plot(s) require immediate attention.` : 'No critical alerts.'} Sensor array: ${state.hardware.sensorStatus}.`
  }

  // Active interventions
  if (/intervention|action|deploy|treat|fix|resolv/.test(q)) {
    if (state.pendingInterventions.length === 0) {
      return `No active interventions. Field conditions within parameters — continuing passive monitoring.`
    }
    const list = state.pendingInterventions
      .map(i => `${i.type === 'irrigation' ? 'irrigation' : 'nutrient correction'} in Sector ${i.sector} (${i.ticksRemaining} cycle${i.ticksRemaining !== 1 ? 's' : ''} remaining)`)
      .join('; ')
    return `${state.pendingInterventions.length} active intervention(s): ${list}.`
  }

  // Specific sector query: "sector E4" or "E4" or "plot E4"
  const sectorMatch = q.match(/(?:sector\s+)?([a-j])(\d{1,2})/)
  if (sectorMatch) {
    const rowChar = sectorMatch[1].toUpperCase()
    const col = parseInt(sectorMatch[2]) - 1
    const rowIdx = SECTOR_ROWS.indexOf(rowChar)
    if (rowIdx !== -1 && col >= 0 && col < 10) {
      const plot = state.plots.find(p => p.x === col && p.y === rowIdx)
      if (plot) {
        const rec = state.recommendations.find(r => r.targetPlots.includes(plot.id))
        const recMsg = rec ? ` Active recommendation: ${rec.message}` : ' No active recommendation for this sector.'
        return `Sector ${rowChar}${col + 1}: health ${plot.health.toFixed(0)}%, moisture ${plot.moisture.toFixed(1)}%, pH ${plot.ph.toFixed(2)}, status ${plot.status.toUpperCase()}. NPK N:${plot.npk.n.toFixed(0)} P:${plot.npk.p.toFixed(0)} K:${plot.npk.k.toFixed(0)}.${recMsg}`
      }
    }
  }

  // Fleet / drones / sensors
  if (/drone|fleet|sensor|hardware|scan/.test(q)) {
    const idle = state.hardware.droneFleet.filter(d => d.status === 'idle').length
    const maint = state.hardware.droneFleet.filter(d => d.status === 'maintenance').length
    return `Fleet: ${scanningDrones}/3 scanning, ${idle} idle, ${maint} in maintenance. Sensor array: ${state.hardware.sensorStatus}. ${scanningDrones} scanning drone(s) providing real-time field coverage. Detection confidence affected by fleet availability.`
  }

  // Recommendation
  if (/recommend|suggest|advice|what should|priority/.test(q)) {
    if (state.activeRecommendation) {
      return `Active recommendation (${state.activeRecommendation.priority} priority): ${state.activeRecommendation.message} Projected impact: ${state.activeRecommendation.impact}.`
    }
    if (criticalPlots.length > 0) {
      const worst = criticalPlots.sort((a, b) => a.health - b.health)[0]
      return `No formal recommendation queued, but Sector ${sectorLabel(worst.x, worst.y)} is critical at ${worst.health.toFixed(0)}% health. Manual inspection advised.`
    }
    return `No active recommendation. Field conditions stable. Continue monitoring clusters in warning zones.`
  }

  // Worst / critical / alerts / problems
  if (/worst|critical|alert|problem|stress|danger/.test(q)) {
    if (criticalPlots.length === 0 && warningPlots.length === 0) {
      return `No critical or warning plots detected. All ${healthyPlots.length} plots are healthy.`
    }
    const worst = [...criticalPlots, ...warningPlots]
      .sort((a, b) => a.health - b.health)
      .slice(0, 4)
    const list = worst.map(p => `${sectorLabel(p.x, p.y)} (${p.health.toFixed(0)}% · ${p.status})`).join(', ')
    return `${criticalPlots.length} critical, ${warningPlots.length} warning plots. Most stressed: ${list}.`
  }

  // Default — state snapshot
  const fallbacks = [
    `Monitoring ${state.plots.length} plots at tick ${state.tick}. Health avg ${avgHealth.toFixed(1)}%, moisture ${avgMoisture.toFixed(1)}%. Try asking about yield, moisture, soil health, fleet, or a specific sector like "E4".`,
    `System active — ${criticalPlots.length + warningPlots.length} plots flagged, ${state.pendingInterventions.length} intervention(s) running. Ask me about yield forecast, active interventions, or a sector status.`,
    `Field intelligence at tick ${state.tick}: ${healthyPlots.length} healthy, ${warningPlots.length} warning, ${criticalPlots.length} critical. Yield projected at ${state.yieldData.projectedYield.toFixed(1)}. What would you like to know?`,
  ]
  return fallbacks[state.tick % fallbacks.length]
}
