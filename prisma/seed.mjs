import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

// Rough bounding boxes
const boxes = {
  PUNE:   { lat: 18.52,  lng: 73.86,  jitter: 0.08 },
  MUMBAI: { lat: 19.076, lng: 72.877, jitter: 0.09 },
}

function jitter(center, j) {
  return {
    lat: center.lat + (Math.random() - 0.5) * j,
    lng: center.lng + (Math.random() - 0.5) * j,
  }
}

const names = [
  'St. Xavier High School', 'Sunrise Public School', 'Green Valley School',
  'Riverdale Academy', 'Bluebell Convent', 'Lotus International',
  'Mount Carmel School', 'City Scholars', 'Heritage High', 'Harmony Public'
]

const pick = (arr) => arr[Math.floor(Math.random()*arr.length)]
const phones = ['+91-98765-00001', '+91-98765-00002', '+91-98765-00003', '+91-98765-00004']
const principals = ['A. Sharma', 'R. Mehta', 'S. Iyer', 'P. Khan', 'K. Nair']
const statuses = ['COLD','WARM','HOT']

async function main() {
  await prisma.visit.deleteMany()
  await prisma.school.deleteMany()

  const schools = []
  for (let i=0;i<20;i++){
    const city = i%2===0 ? 'Pune' : 'Mumbai'
    const box = city==='Pune' ? boxes.PUNE : boxes.MUMBAI
    const {lat,lng} = jitter(box, box.jitter)
    schools.push({
      name: `${pick(names)} ${i+1}`,
      address: `${Math.floor(Math.random()*200)+1} Main Road, ${city}`,
      city,
      lat, lng,
      principalName: pick(principals),
      principalPhone: pick(phones),
      leadStatus: pick(statuses),
      totalOrders: Math.floor(Math.random()*20),
      lastPurchaseAt: Math.random() > 0.5 ? new Date(Date.now()-Math.random()*200*86400000) : null,
      notes: Math.random()>0.7 ? 'Prefers science textbooks' : null,
    })
  }

  await prisma.school.createMany({ data: schools })
  const all = await prisma.school.findMany()

  // Add a couple of visits
  for (const s of all.slice(0,6)){
    await prisma.visit.create({
      data: { schoolId: s.id, status: 'DONE', note: 'Intro meeting' }
    })
  }
  console.log(`Seeded ${all.length} schools`)
}

main().finally(()=>prisma.$disconnect())
