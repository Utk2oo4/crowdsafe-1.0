const TYPE_META = {
    add_exit: { icon: '🚪', label: 'Add Exit', badgeClass: 'badge-red' },
    widen_path: { icon: '↔️', label: 'Widen Corridor', badgeClass: 'badge-yellow' },
    add_entry: { icon: '🚶', label: 'Add Entry Gate', badgeClass: 'badge-yellow' },
    add_barrier: { icon: '🚧', label: 'Add Barrier', badgeClass: 'badge-green' },
}

export default function RecommendationPanel({ recommendations = [], onHighlight }) {
    if (recommendations.length === 0) {
        return (
            <div className="glass p-6 h-full flex flex-col items-center justify-center text-center gap-3">
                <div className="text-4xl">✅</div>
                <p className="text-risk-green font-semibold">No Critical Bottlenecks</p>
                <p className="text-gray-400 text-sm">All zones are within safe density limits.</p>
            </div>
        )
    }

    return (
        <div className="glass p-4 flex flex-col gap-3 overflow-y-auto max-h-[520px]">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-widest mb-1">
                Safety Recommendations
            </h3>

            {recommendations.map((rec, i) => {
                const meta = TYPE_META[rec.type] || { icon: '⚠️', label: rec.type, badgeClass: 'badge-yellow' }
                return (
                    <div
                        key={rec.id || i}
                        className="p-4 rounded-xl border border-border bg-surface-2 hover:border-accent/40 transition-all cursor-pointer animate-fadeInUp"
                        style={{ animationDelay: `${i * 80}ms` }}
                        onClick={() => onHighlight?.(rec)}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <span className="text-lg">{meta.icon}</span>
                                <span className="text-sm font-semibold text-white">{meta.label}</span>
                            </div>
                            {/* Impact badge */}
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${meta.badgeClass}`}>
                                −{rec.impact_reduction_pct}% risk
                            </span>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-gray-300 leading-relaxed">{rec.description}</p>

                        {/* Coordinates */}
                        {rec.coordinates && (
                            <div className="mt-2 text-xs text-gray-500">
                                📍 ({rec.coordinates.x?.toFixed(0)}, {rec.coordinates.y?.toFixed(0)})
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}
