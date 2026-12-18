import { useState } from 'react'
import { CalendarDays, MapPin } from 'lucide-react'
import { customerLocations, timeframeOptions, type AnalyticsTimeframe } from './mockAnalyticsData'

type CustomersByLocationCardProps = {
  timeframe: AnalyticsTimeframe
  onTimeframeChange: (timeframe: AnalyticsTimeframe) => void
  visitorCount?: number
}

export default function CustomersByLocationCard({ timeframe, onTimeframeChange, visitorCount }: CustomersByLocationCardProps) {
  const [activeLocation, setActiveLocation] = useState(0)
  const locations = visitorCount === undefined
    ? customerLocations
    : [{ ...customerLocations[0], customers: visitorCount.toLocaleString() }]
  const active = locations[activeLocation]

  return (
    <section className="analytics-panel analytics-location-panel" aria-labelledby="analytics-location-title">
      <div className="analytics-panel-heading">
        <div>
          <h2 id="analytics-location-title">Customers by Location</h2>
          <p>Customer distribution around the world</p>
        </div>
        <label className="analytics-chart-timeframe">
          <CalendarDays size={14} aria-hidden="true" />
          <select aria-label="Customer location timeframe" value={timeframe} onChange={(event) => onTimeframeChange(event.target.value as AnalyticsTimeframe)}>
            {timeframeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <div className="analytics-map-wrap">
        <svg className="analytics-world-map" viewBox="0 0 640 280" role="img" aria-label="Stylized world map showing customer locations">
          <path d="M37 73 60 49 93 42 110 52 130 50 146 65 135 81 119 83 112 102 97 111 91 132 72 139 62 126 47 125 43 104 31 94Z" />
          <path d="m125 147 16 6 13 19-4 18 15 13-7 22-13 18-11 34-13-10-2-26-12-19 4-24-9-24 8-16Z" />
          <path d="m273 57 22-12 38 3 14 12 26-5 24 11 31-4 23 14 24 2 15 14 29-1 25 14-8 12-29 1-15 13-23-4-10 15-24 4-10 16-21-3-15 12-19-7-13 13-12-6-4-19-15-9-4-17-20-4-10-22-20-4-8-19-19 2-17-13-23-2-5-13Z" />
          <path d="m324 157 27 3 17 18-9 20-17 8-8 22-16 9-9-18-14-12 5-23 13-13Z" />
          <path d="m477 196 23-10 32 6 21 17-11 18-27 4-20-12-20 1-12-11Z" />
          <path d="m559 210 8-5 8 7-5 8-9-1Z" />
          {locations.map((location, index) => (
            <g
              key={location.name}
              className={`analytics-map-marker${activeLocation === index ? ' is-active' : ''}`}
              transform={`translate(${location.x * 6.4} ${location.y * 2.8})`}
              role="button"
              tabIndex={0}
              aria-label={`${location.name}: ${location.customers} customers`}
              onMouseEnter={() => setActiveLocation(index)}
              onFocus={() => setActiveLocation(index)}
              onClick={() => setActiveLocation(index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setActiveLocation(index)
                }
              }}
            >
              <circle className="analytics-map-marker-halo" r="11" />
              <circle className="analytics-map-marker-dot" r="5" />
            </g>
          ))}
        </svg>
        <div className={`analytics-map-callout is-${active.tone}`} style={{ left: `${active.x}%`, top: `${active.y}%` }}>
          <span><MapPin size={13} aria-hidden="true" /> {active.name}</span>
          <strong>{active.customers} customers</strong>
        </div>
      </div>
      <div className="analytics-location-list" aria-label="Customer regions">
        {locations.map((location, index) => (
          <button type="button" key={location.name} className={activeLocation === index ? 'is-active' : ''} onClick={() => setActiveLocation(index)}>
            <span className={`analytics-location-dot is-${location.tone}`} />
            <span>{location.name}</span>
            <strong>{location.customers}</strong>
          </button>
        ))}
      </div>
    </section>
  )
}
