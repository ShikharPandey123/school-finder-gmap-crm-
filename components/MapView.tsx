'use client'

import * as React from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { MarkerClusterer } from '@googlemaps/markerclusterer'

type School = {
  id: string
  name: string
  lat: number
  lng: number
  leadStatus: 'COLD' | 'WARM' | 'HOT'
  address: string
  principalName: string
  principalPhone: string
  distanceMeters: number
}

type MapViewProps = {
  origin: google.maps.LatLngLiteral | null
  destination?: google.maps.LatLngLiteral | null
  route?: google.maps.DirectionsResult | null
  schools: School[]
  onLog: (schoolId: string, status: 'DONE' | 'NO_SHOW' | 'RESCHEDULED') => void
  onMapLoad?: (map: google.maps.Map) => void // ✅ included here
}

function iconFor(status: School['leadStatus']) {
  const colors = { HOT: 'red', WARM: 'orange', COLD: 'steelblue' } as const
  const c = colors[status]
  return {
    path: 'M12 2C7.58 2 4 5.58 4 10c0 5.25 8 12 8 12s8-6.75 8-12c0-4.42-3.58-8-8-8z',
    fillColor: c,
    fillOpacity: 0.9,
    strokeColor: 'white',
    strokeWeight: 1,
    scale: 1.2,
  } as google.maps.Symbol
}

export default function MapView({
  origin,
  destination,
  route,
  schools,
  onLog,
  onMapLoad, // ✅ now properly destructured
}: MapViewProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const mapRef = React.useRef<google.maps.Map | null>(null)

  React.useEffect(() => {
    if (!origin) return // wait until origin is set

    const loader = new Loader({
      apiKey: process.env.NEXT_PUBLIC_GMAPS_KEY!,
      libraries: [], // keep empty unless you need 'places', 'geometry', etc.
    })

    let cluster: MarkerClusterer | null = null

    loader.load().then((google) => {
      if (!ref.current) return

      const map = new google.maps.Map(ref.current, { center: origin, zoom: 10 })
      mapRef.current = map

      // ✅ Call the callback to forward map instance
      if (onMapLoad) {
        onMapLoad(map)
      }

      // Origin marker
      new google.maps.Marker({ position: origin, map, title: 'Start' })

      // Destination marker
      if (destination) {
        new google.maps.Marker({ position: destination, map, title: 'Destination' })
      }

      // Render route if provided
      if (route) {
        const dirRenderer = new google.maps.DirectionsRenderer({ map })
        dirRenderer.setDirections(route)
      }

      // School markers
      const markers = schools.map((s) => {
        const m = new google.maps.Marker({
          position: { lat: s.lat, lng: s.lng },
          title: `${s.name} (${s.leadStatus})`,
          icon: iconFor(s.leadStatus),
        })

        const info = new google.maps.InfoWindow({
          content: `
            <div class="font-sans text-sm space-y-2">
              <div class="font-semibold text-gray-800">${s.name}</div>
              <div class="text-gray-600">${s.address}</div>
              <div class="text-gray-700">Lead:
                <span class="font-medium">${s.leadStatus}</span>
              </div>
              <div class="text-gray-700">Distance: ${(s.distanceMeters / 1000).toFixed(1)} km</div>
              <div class="text-gray-700">Principal: ${s.principalName} (${s.principalPhone})</div>
              <div class="mt-3 flex gap-2">
                <button id="done-${s.id}"
                  class="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded-lg shadow">
                  Meeting Done
                </button>
                <button id="no-${s.id}"
                  class="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded-lg shadow">
                  No Show
                </button>
                <button id="re-${s.id}"
                  class="px-3 py-1 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg shadow">
                  Reschedule
                </button>
              </div>
            </div>`,
        })

        m.addListener('click', () => {
          info.open({ anchor: m, map })
          google.maps.event.addListenerOnce(info, 'domready', () => {
            const g = (id: string) => document.getElementById(id)
            g(`done-${s.id}`)?.addEventListener('click', () => onLog(s.id, 'DONE'))
            g(`no-${s.id}`)?.addEventListener('click', () => onLog(s.id, 'NO_SHOW'))
            g(`re-${s.id}`)?.addEventListener('click', () => onLog(s.id, 'RESCHEDULED'))
          })
        })

        return m
      })

      cluster = new MarkerClusterer({ markers, map })

      // Fit bounds to include everything
      const bounds = new google.maps.LatLngBounds(origin)
      if (destination) bounds.extend(destination)
      schools.forEach((s) => bounds.extend({ lat: s.lat, lng: s.lng }))
      map.fitBounds(bounds, 48)
    })

    return () => {
      mapRef.current = null
      cluster?.clearMarkers()
    }
  }, [origin, destination, route, schools, onLog, onMapLoad])

  if (!origin) {
    return (
      <div className="w-full h-full flex items-center justify-center text-gray-600 border-2 border-dashed rounded-xl">
        <p className="text-sm">Enter a start location to view the map</p>
      </div>
    )
  }

  return <div ref={ref} className="w-full h-full rounded-xl shadow-md" />
}
