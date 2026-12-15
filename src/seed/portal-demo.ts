import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import type { Payload } from 'payload'
import { getPayload } from 'payload'
import { INTERVAL_MS, simulate } from '../lib/trace-sim'
import config from '../payload.config'

// Demo accounts and data so the portal can be seen working. Run it only against a development or staging database:
//   PORTAL_DEMO=add    pnpm seed:portal-demo     creates 2 buyers, 2 producers, 3 lots, 2 contracts, 2 shipments with readings
//   PORTAL_DEMO=remove pnpm seed:portal-demo     deletes everything it created
// Passwords are random and printed once. The demo lots are NOT published, so nothing appears on the public site.

export const DEMO = {
  buyerA: 'demo-buyer-a@example.test',
  buyerB: 'demo-buyer-b@example.test',
  producer: 'demo-producer@example.test',
  lotIds: ['DEMO-LOT-01', 'DEMO-LOT-02', 'DEMO-LOT-03'],
  contracts: ['DEMO-C-A', 'DEMO-C-B'],
  devices: ['DEMO-TQ-A1', 'DEMO-TQ-B1'],
  producerName: 'Demo producer (not a real producer)',
  // A second producer with one lot, so a producer's view of someone else's lot can be checked.
  otherProducerName: 'Other demo producer (not a real producer)',
}

const idsOf = async (payload: Payload, collection: string, field: string, values: string[]) =>
  (
    (
      await payload.find({
        collection: collection as never,
        where: { [field]: { in: values } },
        limit: 100,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as unknown as { id: number }[]
  ).map((d) => d.id)

async function remove(payload: Payload) {
  const userIds = await idsOf(payload, 'users', 'email', [DEMO.buyerA, DEMO.buyerB, DEMO.producer])
  const shipments = await idsOf(payload, 'shipments', 'deviceId', DEMO.devices)
  const del = async (collection: string, where: Record<string, unknown>) =>
    payload.delete({ collection: collection as never, where: where as never, overrideAccess: true })
  if (shipments.length) await del('readings', { shipment: { in: shipments } })
  await del('shipments', { deviceId: { in: DEMO.devices } })
  await del('contracts', { reference: { in: DEMO.contracts } })
  if (userIds.length) await del('visit-requests', { requester: { in: userIds } })
  await del('lots', { lotId: { in: DEMO.lotIds } })
  await del('producers', { name: { in: [DEMO.producerName, DEMO.otherProducerName] } })
  await del('users', { email: { in: [DEMO.buyerA, DEMO.buyerB, DEMO.producer] } })
  payload.logger.info('portal demo: removed')
}

async function add(payload: Payload) {
  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs === 0) throw new Error('Create the admin account first (open /admin), then run this again.')
  if ((await idsOf(payload, 'users', 'email', [DEMO.buyerA])).length)
    throw new Error('The demo data already exists. Run PORTAL_DEMO=remove first.')

  const pass = () => randomBytes(12).toString('base64url')
  const passwords = { buyerA: pass(), buyerB: pass(), producer: pass() }
  const mk = async (collection: string, data: Record<string, unknown>) =>
    (await payload.create({
      collection: collection as never,
      data: data as never,
      depth: 0,
      overrideAccess: true,
    })) as unknown as { id: number }

  const producer = await mk('producers', {
    name: DEMO.producerName,
    collective: 'Demo collective',
    consentOnFile: false,
  })
  const otherProducer = await mk('producers', {
    name: DEMO.otherProducerName,
    collective: 'Other demo collective',
    consentOnFile: false,
  })
  const buyerA = await mk('users', {
    email: DEMO.buyerA,
    password: passwords.buyerA,
    name: 'Demo Buyer A',
    company: 'Demo Roasters A',
    role: 'buyer',
  })
  const buyerB = await mk('users', {
    email: DEMO.buyerB,
    password: passwords.buyerB,
    name: 'Demo Buyer B',
    company: 'Demo Roasters B',
    role: 'buyer',
  })
  await mk('users', {
    email: DEMO.producer,
    password: passwords.producer,
    name: 'Demo Producer',
    role: 'producer',
    producer: producer.id,
  })

  const lots: { id: number }[] = []
  for (const [i, lotId] of DEMO.lotIds.slice(0, 2).entries()) {
    lots.push(
      await mk('lots', {
        lotId,
        name: `Demo lot ${i + 1}`,
        producer: producer.id,
        process: i === 0 ? 'Natural' : 'Washed',
        score: 86 + i,
        bags: 120 - i * 40,
        status: 'available',
        illustrative: true,
        published: false,
        signOffStatus: 'draft',
      }),
    )
  }
  const foreignLot = await mk('lots', {
    lotId: DEMO.lotIds[2],
    name: 'Demo lot 3 (another producer)',
    producer: otherProducer.id,
    process: 'Honey',
    score: 85,
    bags: 30,
    status: 'available',
    illustrative: true,
    published: false,
    signOffStatus: 'draft',
  })
  const cA = await mk('contracts', {
    reference: DEMO.contracts[0],
    buyer: buyerA.id,
    lots: [lots[0].id],
    status: 'active',
  })
  const cB = await mk('contracts', {
    reference: DEMO.contracts[1],
    buyer: buyerB.id,
    lots: [lots[1].id],
    status: 'active',
  })

  const now = Date.now()
  for (const [device, contract, days, scenario] of [
    [DEMO.devices[0], cA.id, 30, 'typical'],
    [DEMO.devices[1], cB.id, 10, 'clean'],
  ] as const) {
    const shipment = await mk('shipments', {
      deviceId: device,
      route: 'Djibouti to Hamburg (demo)',
      contract,
      status: 'in-transit',
    })
    const v = simulate('Hamburg', days, scenario)
    for (let from = 0; from < v.N; from += 50) {
      const batch = []
      for (let i = from; i < Math.min(from + 50, v.N); i++) {
        batch.push(
          mk('readings', {
            shipment: shipment.id,
            at: new Date(now - (v.N - 1 - i) * INTERVAL_MS).toISOString(),
            temperatureC: Math.round(v.T[i] * 100) / 100,
            humidityRH: Math.round(v.H[i] * 100) / 100,
            lat: Math.round(v.lat[i] * 1e5) / 1e5,
            lng: Math.round(v.lon[i] * 1e5) / 1e5,
          }),
        )
      }
      await Promise.all(batch)
    }
  }

  const day = (n: number) => new Date(now + n * 86_400_000).toISOString().slice(0, 10)
  await mk('visit-requests', {
    requester: buyerA.id,
    session: 'Demo session',
    from: `${day(20)}T12:00:00.000Z`,
    to: `${day(22)}T12:00:00.000Z`,
    slot: 9,
    groupSize: 2,
    name: 'Demo Buyer A',
    email: DEMO.buyerA,
  })

  const out = {
    buyerA: { email: DEMO.buyerA, password: passwords.buyerA, shipmentDevice: DEMO.devices[0] },
    buyerB: { email: DEMO.buyerB, password: passwords.buyerB, shipmentDevice: DEMO.devices[1] },
    producer: {
      email: DEMO.producer,
      password: passwords.producer,
      lotIds: DEMO.lotIds.slice(0, 2),
      foreignLotId: foreignLot.id,
    },
  }
  if (process.env.PORTAL_DEMO_OUT) writeFileSync(process.env.PORTAL_DEMO_OUT, JSON.stringify(out, null, 2))
  console.log('\nDemo sign-ins (shown once, write them down):')
  for (const [who, v] of Object.entries(out)) console.log(`  ${who}: ${v.email}  /  ${v.password}`)
  console.log('\nRemove it all later with: PORTAL_DEMO=remove pnpm seed:portal-demo\n')
}

const mode = process.env.PORTAL_DEMO
if (mode !== 'add' && mode !== 'remove') {
  console.log('Set PORTAL_DEMO=add or PORTAL_DEMO=remove, for example:  PORTAL_DEMO=add pnpm seed:portal-demo')
  process.exit(1)
}
const payload = await getPayload({ config })
try {
  if (mode === 'add') await add(payload)
  else await remove(payload)
} catch (e) {
  console.error(`portal demo: ${e instanceof Error ? e.message : String(e)}`)
  process.exit(1)
}
process.exit(0)
