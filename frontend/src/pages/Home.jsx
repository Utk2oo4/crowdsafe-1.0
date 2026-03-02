import { useState } from 'react'
import axios from 'axios'
import FloorplanEditor from '../components/FloorplanEditor'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

const INFLOW_OPTIONS = [
    { label: '1K / hr', value: 1000 },
    { label: '5K / hr', value: 5000 },
    { label: '10K / hr', value: 10000 },
    { label: '20K / hr', value: 20000 },
]

export default function Home({
    onSimulationReady, onGraphReady, onFloorplanLoad, onVenuePayload,
    floorplanImage, venuePayload, graphId,
}) {
    const [step, setStep] = useState(1) // 1=editor, 2=configure, 3=loading
    const [crowdSize, setCrowdSize] = useState(1000)
    const [inflowRate, setInflowRate] = useState(5000)
    const [error, setError] = useState(null)

    const handleVenueReady = async (payload) => {
        onVenuePayload?.(payload)
        setError(null)
        setStep(3)
        try {
            const res = await axios.post(`${API_BASE}/venue`, payload)
            onGraphReady?.(res.data.graph_id)
            setStep(2)
        } catch (e) {
            setError(e.response?.data?.detail || 'Failed to build venue model. Check backend.')
            setStep(1)
        }
    }

    const handleRunSimulation = async () => {
        if (!graphId) return
        setError(null)
        setStep(3)
        try {
            const res = await axios.post(`${API_BASE}/simulate`, {
                graph_id: graphId,
                crowd_size: crowdSize,
                inflow_rate: inflowRate,
                timesteps: 50,
                agent_params: { speed: 1.4, avoidance_radius: 0.8 },
            })
            onSimulationReady?.(res.data)
        } catch (e) {
            setError(e.response?.data?.detail || 'Simulation failed. Check backend.')
            setStep(2)
        }
    }

    return (
        <div className="min-h-screen flex flex-col">
            {/* Header */}
            <header className="border-b border-border px-8 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-bg font-bold text-sm">
                        CG
                    </div>
                    <span className="font-semibold text-white tracking-tight">CrowdGuard AI</span>
                    <span className="text-xs text-gray-500 border border-border px-2 py-0.5 rounded-full">Beta</span>
                </div>
                <p className="text-xs text-gray-500">No cameras · No biometrics · Synthetic simulation only</p>
            </header>

            <main className="flex-1 px-8 py-8 max-w-6xl mx-auto w-full">
                {/* Hero */}
                {step === 1 && (
                    <div className="mb-8 animate-fadeInUp">
                        <h1 className="text-3xl font-bold text-white mb-2">
                            Prevent crowd crush{' '}
                            <span className="text-accent">before it happens</span>
                        </h1>
                        <p className="text-gray-400 text-sm max-w-xl">
                            Upload your venue floorplan, mark entry gates and exits, then simulate
                            thousands of agents to find dangerous bottlenecks and get actionable fixes.
                        </p>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="mb-4 px-4 py-3 rounded-lg badge-red text-sm animate-fadeInUp">
                        ⚠️ {error}
                    </div>
                )}

                {/* Step 1: Venue editor */}
                {step !== 3 && (
                    <FloorplanEditor
                        onVenueReady={handleVenueReady}
                        onImageLoad={onFloorplanLoad}
                    />
                )}

                {/* Step 2: Configure simulation */}
                {step === 2 && (
                    <div className="mt-6 glass p-6 animate-fadeInUp">
                        <h2 className="text-lg font-semibold text-white mb-4">⚙️ Configure Simulation</h2>
                        <div className="grid grid-cols-2 gap-6">
                            {/* Crowd size */}
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">
                                    Crowd Size: <span className="text-white font-semibold">{crowdSize.toLocaleString()} agents</span>
                                </label>
                                <input
                                    type="range"
                                    min={100}
                                    max={10000}
                                    step={100}
                                    value={crowdSize}
                                    onChange={e => setCrowdSize(Number(e.target.value))}
                                    className="w-full accent-accent"
                                />
                                <div className="flex justify-between text-xs text-gray-600 mt-1">
                                    <span>100</span><span>10,000</span>
                                </div>
                            </div>

                            {/* Inflow rate */}
                            <div>
                                <label className="block text-sm text-gray-400 mb-2">Crowd Inflow Rate</label>
                                <div className="grid grid-cols-2 gap-2">
                                    {INFLOW_OPTIONS.map(opt => (
                                        <button
                                            key={opt.value}
                                            onClick={() => setInflowRate(opt.value)}
                                            className={`py-2 rounded-lg text-sm font-medium border transition-all ${inflowRate === opt.value
                                                ? 'border-accent text-accent bg-accent/10'
                                                : 'border-border text-gray-400 hover:border-gray-500'
                                                }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center gap-3">
                            <button onClick={handleRunSimulation} className="btn-primary text-base px-6 py-3">
                                🚀 Run Simulation
                            </button>
                            <span className="text-xs text-gray-500">50 timesteps · ~5 min simulated flow</span>
                        </div>
                    </div>
                )}

                {/* Step 3: Loading */}
                {step === 3 && (
                    <div className="mt-16 flex flex-col items-center gap-6 animate-fadeInUp">
                        <div className="w-16 h-16 rounded-full border-4 border-accent border-t-transparent animate-spin-slow" />
                        <p className="text-gray-300 text-lg font-medium">Running simulation…</p>
                        <p className="text-gray-500 text-sm">Spawning agents and computing densities</p>
                        <div className="flex gap-2 mt-2">
                            {['🟢', '🟡', '🔴'].map((e, i) => (
                                <span key={i} className="text-2xl animate-pulse" style={{ animationDelay: `${i * 300}ms` }}>{e}</span>
                            ))}
                        </div>
                    </div>
                )}
            </main>
        </div>
    )
}
