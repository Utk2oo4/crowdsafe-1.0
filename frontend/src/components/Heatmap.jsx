import Plot from 'react-plotly.js'

const COLOR_SCALE = [
    [0.0, '#00e676'],   // green — safe
    [0.35, '#ffeb3b'],   // yellow — warning
    [1.0, '#f44336'],   // red — critical
]

const MAX_DENSITY = 8.0  // scale ceiling for color normalization

export default function Heatmap({ zoneDensities, zones, floorplanImage, width = 900, height = 520 }) {
    if (!zoneDensities || zoneDensities.length === 0) {
        return (
            <div
                className="flex items-center justify-center rounded-xl border border-border"
                style={{ width, height, background: '#1a1d27' }}
            >
                <p className="text-gray-500 text-sm">Waiting for simulation data…</p>
            </div>
        )
    }

    // Map zone densities to x/y scatter heatmap points
    const zoneMap = Object.fromEntries((zones || []).map(z => [z.id, z]))

    const hoverText = zoneDensities.map(zd => {
        const zone = zoneMap[zd.zone_id]
        const label = zone?.label || zd.zone_id
        return `${label}<br>${zd.density_per_m2.toFixed(2)} ppl/m²<br>Risk: ${zd.risk_level.toUpperCase()}`
    })

    const xVals = zoneDensities.map(zd => (zoneMap[zd.zone_id]?.coordinates?.x || 0))
    const yVals = zoneDensities.map(zd => (zoneMap[zd.zone_id]?.coordinates?.y || 0))
    const zVals = zoneDensities.map(zd => Math.min(zd.density_per_m2 / MAX_DENSITY, 1.0))

    // Background image layout if floorplan provided
    const images = floorplanImage ? [{
        source: floorplanImage,
        xref: 'x', yref: 'y',
        x: 0, y: 0,
        sizex: width, sizey: height,
        xanchor: 'left', yanchor: 'top',
        opacity: 0.55,
        layer: 'below',
    }] : []

    return (
        <div className="rounded-xl overflow-hidden border border-border">
            <Plot
                data={[{
                    type: 'scatter',
                    mode: 'markers',
                    x: xVals,
                    y: yVals,
                    marker: {
                        size: 48,
                        color: zVals,
                        colorscale: COLOR_SCALE,
                        opacity: 0.75,
                        cmin: 0,
                        cmax: 1,
                        colorbar: {
                            title: 'Density (ppl/m²)',
                            tickvals: [0, 0.25, 0.5, 0.75, 1.0],
                            ticktext: ['0', '2', '4', '6', '8+'],
                            thickness: 12,
                            len: 0.6,
                            bgcolor: 'rgba(26,29,39,0.8)',
                            bordercolor: '#2a2d3a',
                            tickfont: { color: '#e8eaf6', size: 10 },
                            titlefont: { color: '#e8eaf6', size: 11 },
                        },
                    },
                    text: hoverText,
                    hovertemplate: '%{text}<extra></extra>',
                }]}
                layout={{
                    width,
                    height,
                    paper_bgcolor: '#1a1d27',
                    plot_bgcolor: '#1a1d27',
                    margin: { l: 0, r: 0, t: 0, b: 0 },
                    xaxis: {
                        range: [0, width],
                        showgrid: false,
                        zeroline: false,
                        showticklabels: false,
                    },
                    yaxis: {
                        range: [height, 0],  // invert y to match canvas coordinate system
                        showgrid: false,
                        zeroline: false,
                        showticklabels: false,
                    },
                    images,
                    transition: { duration: 100, easing: 'cubic-in-out' },
                }}
                config={{ displayModeBar: false, responsive: false }}
            />
        </div>
    )
}
