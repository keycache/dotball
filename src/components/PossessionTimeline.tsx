interface PossessionTimelineProps {
  buckets: readonly { startSeconds: number; first: number; second: number }[]
  teamNames: readonly [string, string]
  colours: readonly [string, string]
}

/** One stacked bar per time bucket showing each team's share of the controlled-ball time. */
export default function PossessionTimeline({
  buckets,
  teamNames,
  colours,
}: PossessionTimelineProps) {
  if (buckets.length === 0) return <p className="text-sm text-slate-500">No possession data</p>
  const barWidth = 100 / buckets.length
  return (
    <div>
      <svg
        viewBox="0 0 100 30"
        className="w-full rounded bg-slate-900"
        role="img"
        aria-label="Possession timeline"
        preserveAspectRatio="none"
      >
        {buckets.map((bucket, i) => (
          <g key={bucket.startSeconds}>
            <rect
              x={i * barWidth}
              y={0}
              width={barWidth * 0.9}
              height={(bucket.first / 100) * 30}
              fill={colours[0]}
            >
              <title>{`${bucket.startSeconds}s: ${teamNames[0]} ${bucket.first}%`}</title>
            </rect>
            <rect
              x={i * barWidth}
              y={(bucket.first / 100) * 30}
              width={barWidth * 0.9}
              height={(bucket.second / 100) * 30}
              fill={colours[1]}
            >
              <title>{`${bucket.startSeconds}s: ${teamNames[1]} ${bucket.second}%`}</title>
            </rect>
          </g>
        ))}
      </svg>
      <p className="mt-1 text-xs text-slate-400">
        Each bar is 5 seconds of match time: {teamNames[0]} on top, {teamNames[1]} below.
      </p>
    </div>
  )
}
