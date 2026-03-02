import { useState, useEffect, useRef } from 'react'
import Heatmap from '../components/Heatmap'
import RecommendationPanel from '../components/RecommendationPanel'

const WS_BASE = import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:8000'

export default function Simulation({ simulationData, floorplanImage, venuePayload, graphId, onBack }) {
    const [currentStep, setCurrentStep] = useState(0)
    const [playing, setPlaying] = useState(false)
    const [currentDensities, setCurrentDensities] = useState([])
    const [recommendations, setRecommendations] = useState(simulationData?.recommendations || [])
    const intervalRef = useRef(null)

    const timestepData = simulationData?.timestep_data || []
    const zones = venuePayload?.zones || []
    const peakDensities = simulationData?.peak_densities || []

    // Peak risk summary
    const criticalZones = peakDensities.filter(p => p.peak_density > 5.0)
    const warningZones = peakDensities.filter(p => p.peak_density > 2.0 && p.peak_density <= 5.0)

    // Auto-play animation
    useEffect(() => {
        if (timestepData.length > 0) {
            setCurrentDensities(timestepData[0].zone_densities || [])
        }
    }, [simulationData])

    const togglePlay = () => {
        if (playing) {
            clearInterval(intervalRef.current)
            setPlaying(false)
            return
        }
        setPlaying(true)
        setCurrentStep(0)
        let t = 0
        intervalRef.current = setInterval(() => {
            if (t >= timestepData.length) {
                clearInterval(intervalRef.current)
                setPlaying(false)
                return
            }
            setCurrentDensities(timestepData[t]?.zone_densities || [])
            setCurrentStep(t)
            t++
        }, 150) // ~150ms per timestep = ~7.5 seconds total animation
    }

    // Cleanup on unmount
    useEffect(() => () => clearInterval(intervalRef.current), [])

    const handleStepChange = (t) => {
        setCurrentStep(t)
        setCurrentDensities(timestepData[t]?.zone_densities || [])
    }

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="border-b border-border px-8 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="btn-secondary text-sm px-3 py-1.5">
                        ← Back
                    </button>
                    <div className="w-px h-5 bg-border" />
                    <span className="font-semibold text-white">Simulation Results</span>
                </div>

                {/* Risk summary pills */}
                <div className="flex gap-3 text-xs">
                    <span className={`px-3 py-1 rounded-full ${criticalZones.length > 0 ? 'badge-red' : 'badge-green'}`}>
                        {criticalZones.length > 0 ? `🔴 ${criticalZones.length} Critical` : '🟢 No Critical Zones'}
                    </span>
                    <span className={`px-3 py-1 rounded-full ${warningZones.length > 0 ? 'badge-yellow' : 'badge-green'}`}>
                        {warningZones.length > 0 ? `🟡 ${warningZones.length} Warning` : '🟢 No Warnings'}
                    </span>
                    <span className="badge-green px-3 py-1 rounded-full">
                        ✅ {recommendations.length} Recommendations
                    </span>
                </div>
            </header>

            <main className="flex-1 px-8 py-6 flex flex-col gap-4">
                {/* Controls */}
                <div className="glass px-5 py-3 flex items-center gap-4">
                    <button
                        onClick={togglePlay}
                        className="btn-primary px-4 py-2 text-sm"
                    >
                        {playing ? '⏸ Pause' : '▶ Play Animation'}
                    </button>

                    <div className="flex-1 flex items-center gap-3">
                        <span className="text-xs text-gray-400 whitespace-nowrap">
                            t={currentStep}
                        </span>
                        <input
                            type="range"
                            min={0}
                            max={Math.max(timestepData.length - 1, 0)}
                            value={currentStep}
                            onChange={e => handleStepChange(Number(e.target.value))}
                            className="flex-1 accent-accent"
                        />
                        <span className="text-xs text-gray-400 whitespace-nowrap">
                            t={timestepData.length - 1} (5 min)
                        </span>
                    </div>

                    <div className="flex gap-3 text-xs ml-4">
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-risk-green inline-block" /> &lt;2 ppl/m²
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-risk-yellow inline-block" /> 2-5 ppl/m²
                        </span>
                        <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-risk-red inline-block" /> &gt;5 ppl/m²
                        </span>
                    </div>
                </div>

                {/* Main content: heatmap + recs side by side */}
                <div className="flex gap-4 flex-1">
                    {/* Heatmap */}
                    <div className="flex-1">
                        <Heatmap
                            zoneDensities={currentDensities}
                            zones={zones}
                            floorplanImage={floorplanImage}
                            width={920}
                            height={520}
                        />
                    </div>

                    {/* Recommendation panel */}
                    <div className="w-72 shrink-0">
                        <RecommendationPanel recommendations={recommendations} />
                    </div>
                </div>

                {/* Peak density table */}
                {peakDensities.length > 0 && (
                    <div className="glass p-4 animate-fadeInUp">
                        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-3">
                            Peak Densities by Zone
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                            {peakDensities.map(p => {
                                const risk = p.peak_density > 5 ? 'red' : p.peak_density > 2 ? 'yellow' : 'green'
                                const badge = `badge-${risk}`
                                return (
                                    <div key={p.zone_id} className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-2 border border-border">
                                        <span className="text-xs text-gray-300 truncate max-w-[120px]">{p.zone_id}</span>
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${badge}`}>
                                            {p.peak_density.toFixed(2)} ppl/m²
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
            </main>
        </div>
    )
}
