export type LatLng = { lat: number; lng: number }

export function haversineMeters(a: LatLng, b: LatLng) {
  const R = 6378137
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const aa =
    Math.sin(dLat/2)**2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng/2)**2
  const c = 2 * Math.asin(Math.sqrt(aa))
  return R * c
}

function toRad(d: number) { return (d * Math.PI) / 180 }
