import { useState } from 'react'
import Home from './pages/Home'
import Simulation from './pages/Simulation'

export default function App() {
    const [page, setPage] = useState('home')
    const [simulationData, setSimulationData] = useState(null)
    const [graphId, setGraphId] = useState(null)
    const [floorplanImage, setFloorplanImage] = useState(null)
    const [venuePayload, setVenuePayload] = useState(null)

    const goToSimulation = (data) => {
        setSimulationData(data)
        setPage('simulation')
    }

    const goHome = () => {
        setPage('home')
        setSimulationData(null)
    }

    return (
        <div className="min-h-screen bg-bg text-white font-sans">
            {page === 'home' ? (
                <Home
                    onSimulationReady={goToSimulation}
                    onGraphReady={setGraphId}
                    onFloorplanLoad={setFloorplanImage}
                    onVenuePayload={setVenuePayload}
                    floorplanImage={floorplanImage}
                    venuePayload={venuePayload}
                    graphId={graphId}
                />
            ) : (
                <Simulation
                    simulationData={simulationData}
                    floorplanImage={floorplanImage}
                    venuePayload={venuePayload}
                    graphId={graphId}
                    onBack={goHome}
                />
            )}
        </div>
    )
}
