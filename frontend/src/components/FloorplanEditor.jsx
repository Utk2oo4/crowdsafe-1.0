import { useRef, useEffect, useState, useCallback } from 'react'
import { fabric } from 'fabric'

const TOOL_TYPES = {
    entry: { color: '#00e676', label: 'Entry Gate', icon: '🟢' },
    exit: { color: '#f44336', label: 'Exit', icon: '🔴' },
    zone: { color: '#7986cb', label: 'Zone', icon: '🔵' },
    path: { color: '#ffeb3b', label: 'Path', icon: '🟡' },
}

export default function FloorplanEditor({ onVenueReady, onImageLoad }) {
    const canvasRef = useRef(null)
    const fabricRef = useRef(null)
    const [activeTool, setActiveTool] = useState('entry')
    const [markers, setMarkers] = useState([])
    const [paths, setPaths] = useState([])
    const [imageLoaded, setImageLoaded] = useState(false)
    const [pathStart, setPathStart] = useState(null)
    const floorplanB64Ref = useRef(null)

    // Initialize Fabric.js canvas
    useEffect(() => {
        const canvas = new fabric.Canvas(canvasRef.current, {
            backgroundColor: '#1a1d27',
            selection: true,
        })
        fabricRef.current = canvas

        canvas.on('mouse:down', (opt) => {
            if (!opt.target && activeTool !== 'path') {
                handlePlaceMarker(canvas, opt.pointer)
            }
        })

        return () => canvas.dispose()
    }, [])

    // Sync activeTool into click handler via closure
    useEffect(() => {
        const canvas = fabricRef.current
        if (!canvas) return
        canvas.off('mouse:down')
        canvas.on('mouse:down', (opt) => {
            if (!opt.target) {
                if (activeTool === 'path') return  // paths handled separately
                handlePlaceMarker(canvas, opt.pointer)
            } else if (activeTool === 'path') {
                const clickedData = opt.target?.data
                if (!clickedData) return
                if (!pathStart) {
                    setPathStart(clickedData.id)
                } else {
                    if (pathStart !== clickedData.id) {
                        addPath(canvas, pathStart, clickedData.id, clickedData)
                    }
                    setPathStart(null)
                }
            }
        })
    }, [activeTool, pathStart, markers])

    const handlePlaceMarker = useCallback((canvas, pointer) => {
        const id = `zone_${Date.now()}`
        const toolCfg = TOOL_TYPES[activeTool]

        const circle = new fabric.Circle({
            left: pointer.x - 16,
            top: pointer.y - 16,
            radius: 16,
            fill: toolCfg.color,
            opacity: 0.85,
            stroke: '#ffffff',
            strokeWidth: 2,
            hasControls: false,
            data: { id, type: activeTool, x: pointer.x, y: pointer.y },
        })

        const label = new fabric.Text(toolCfg.label.split(' ')[0], {
            left: pointer.x - 28,
            top: pointer.y + 20,
            fontSize: 11,
            fill: '#ffffff',
            fontFamily: 'Inter',
            selectable: false,
            evented: false,
        })

        const group = new fabric.Group([circle, label], {
            left: pointer.x - 16,
            top: pointer.y - 16,
            hasControls: false,
            data: { id, type: activeTool, x: pointer.x, y: pointer.y },
        })

        canvas.add(group)
        canvas.renderAll()

        setMarkers(prev => [...prev, {
            id,
            label: `${toolCfg.label} ${prev.filter(m => m.type === activeTool).length + 1}`,
            type: activeTool,
            coordinates: { x: Math.round(pointer.x), y: Math.round(pointer.y) },
            area_m2: 25.0,
            capacity: 200,
        }])
    }, [activeTool])

    const addPath = useCallback((canvas, fromId, toId, toData) => {
        const fromMarker = markers.find(m => m.id === fromId)
        if (!fromMarker) return

        const line = new fabric.Line(
            [fromMarker.coordinates.x, fromMarker.coordinates.y, toData.x, toData.y],
            {
                stroke: '#ffeb3b',
                strokeWidth: 2,
                strokeDashArray: [6, 4],
                selectable: false,
                evented: false,
                opacity: 0.7,
            }
        )
        canvas.add(line)
        canvas.sendToBack(line)
        canvas.renderAll()

        const newPath = {
            id: `path_${Date.now()}`,
            from_zone: fromId,
            to_zone: toId,
            width_m: 3.0,
            length_m: 10.0,
        }
        setPaths(prev => [...prev, newPath])
    }, [markers])

    const handleImageUpload = (e) => {
        const file = e.target.files[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = (evt) => {
            const b64 = evt.target.result
            floorplanB64Ref.current = b64
            onImageLoad?.(b64)
            setImageLoaded(true)

            fabric.Image.fromURL(b64, (img) => {
                const canvas = fabricRef.current
                const scale = Math.min(
                    canvas.width / img.width,
                    canvas.height / img.height,
                )
                img.set({ scaleX: scale, scaleY: scale, left: 0, top: 0, selectable: false, evented: false })
                canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas))
            })
        }
        reader.readAsDataURL(file)
    }

    const clearCanvas = () => {
        const canvas = fabricRef.current
        canvas.clear()
        canvas.backgroundColor = '#1a1d27'
        canvas.renderAll()
        setMarkers([])
        setPaths([])
        setPathStart(null)
        setImageLoaded(false)
        floorplanB64Ref.current = null
    }

    const handleExport = () => {
        const entryCount = markers.filter(m => m.type === 'entry').length
        const exitCount = markers.filter(m => m.type === 'exit').length

        if (entryCount === 0) return alert('⚠️ Please place at least one Entry Gate marker.')
        if (exitCount === 0) return alert('⚠️ Please place at least one Exit marker.')

        onVenueReady?.({
            venue_name: 'My Venue',
            floorplan_image: floorplanB64Ref.current,
            zones: markers,
            paths,
        })
    }

    return (
        <div className="flex flex-col gap-4">
            {/* Toolbar */}
            <div className="glass p-3 flex flex-wrap gap-3 items-center">
                {/* Upload */}
                <label className="btn-secondary cursor-pointer text-sm px-3 py-2">
                    📂 Upload Floorplan
                    <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={handleImageUpload} />
                </label>

                <div className="w-px h-6 bg-border" />

                {/* Tool selector */}
                {Object.entries(TOOL_TYPES).map(([key, cfg]) => (
                    <button
                        key={key}
                        onClick={() => { setActiveTool(key); setPathStart(null) }}
                        className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${activeTool === key
                                ? 'border-accent text-accent bg-accent/10'
                                : 'border-border text-gray-400 hover:border-gray-500'
                            }`}
                    >
                        {cfg.icon} {cfg.label}
                    </button>
                ))}

                {activeTool === 'path' && pathStart && (
                    <span className="text-xs text-risk-yellow animate-pulse ml-2">
                        🟡 Click second zone to complete path…
                    </span>
                )}

                <div className="ml-auto flex gap-2">
                    <button onClick={clearCanvas} className="btn-secondary text-sm px-3 py-1.5">
                        🗑️ Clear
                    </button>
                </div>
            </div>

            {/* Canvas */}
            <div className="relative rounded-xl overflow-hidden canvas-active-border">
                {!imageLoaded && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
                        <div className="text-4xl mb-3">🗺️</div>
                        <p className="text-gray-400 text-sm">Upload a PNG floorplan, then place markers</p>
                    </div>
                )}
                <canvas ref={canvasRef} width={900} height={520} />
            </div>

            {/* Marker summary + CTA */}
            <div className="flex items-center justify-between">
                <div className="flex gap-4 text-sm">
                    <span className="text-risk-green">🟢 {markers.filter(m => m.type === 'entry').length} Entry</span>
                    <span className="text-risk-red">🔴 {markers.filter(m => m.type === 'exit').length} Exit</span>
                    <span className="text-[#7986cb]">🔵 {markers.filter(m => m.type === 'zone').length} Zone</span>
                    <span className="text-risk-yellow">🟡 {paths.length} Path</span>
                </div>
                <button
                    onClick={handleExport}
                    disabled={markers.length === 0}
                    className="btn-primary"
                >
                    Build Venue Model →
                </button>
            </div>
        </div>
    )
}
