import { prisma } from '@/lib/db'
import { NextRequest } from 'next/server'
import { MeetingStatus } from '@prisma/client'

export async function POST(req: NextRequest, { params }: { params: { id: string }}) {
  const id = params.id
  const body = await req.json().catch(()=>null)

  if (!body || !body.status) return Response.json({error:'status required'},{status:400})
  const statusStr = String(body.status).toUpperCase()

  if (!['DONE','NO_SHOW','RESCHEDULED'].includes(statusStr)) {
    return Response.json({error:'invalid status'},{status:400})
  }

  const status = statusStr as MeetingStatus
  const rescheduledFor = body.rescheduledFor ? new Date(body.rescheduledFor) : null

  const visit = await prisma.visit.create({
    data: { schoolId: id, status, note: body.note ?? null, rescheduledFor }
  })

  return Response.json(visit, { status: 201 })
}
