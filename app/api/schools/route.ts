// API: list schools (filter + distance sort)
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db'
import { haversineMeters } from '@/lib/geo'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const url = new URL(req.url)
  const originQ = url.searchParams.get('origin') // "lat,lng"
  const statuses = (url.searchParams.get('status') ?? '')
    .split(',')
    .map(s => s.trim().toUpperCase())
    .filter(Boolean) as ('COLD'|'WARM'|'HOT')[]

  if (!originQ) return Response.json({ error: 'origin required: lat,lng' }, { status: 400 })

  const [olat, olng] = originQ.split(',').map(Number)
  if (Number.isNaN(olat) || Number.isNaN(olng)) {
    return Response.json({ error: 'invalid origin' }, { status: 400 })
  }

  const where = statuses.length ? { leadStatus: { in: statuses } } : {}
  const rows = await prisma.school.findMany({ where })

  const enriched = rows.map(s => ({
    ...s,
    distanceMeters: Math.round(haversineMeters({lat: olat, lng: olng}, {lat: s.lat, lng: s.lng}))
  }))
  enriched.sort((a,b) => a.distanceMeters - b.distanceMeters)

  return Response.json(enriched)
}
