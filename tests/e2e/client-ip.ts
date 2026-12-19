import { randomInt } from 'node:crypto'
import { test } from '@playwright/test'

// A fake client address for the rate limiter, unique to the caller.
//
// The limiter counts requests per address, and two things used to make those counts collide:
//   - the desktop and mobile projects run at the same time in separate worker processes, and a counter that
//     starts at zero in each of them hands both workers the same address;
//   - the counts outlive a test run, so running the same spec twice in a row reused every address.
// Either way a test that expects a 200 gets a 429, about one run in three. The address below is unique per
// run (a random second octet, chosen once per worker process), per spec file (the lane) and per call.
//
// Call it as clientIp(6) in visits, clientIp(3) in quotes, and so on: the number is the spec file's own lane.

const RUN = randomInt(1, 255)
const seen = new Map<number, number>()

export const clientIp = (lane: number) => {
  const n = (seen.get(lane) ?? 0) + 1
  seen.set(lane, n)
  const worker = test.info().workerIndex
  return `10.${RUN}.${(lane * 7 + worker) % 256}.${n % 250}`
}

export const clientIpHeaders = (lane: number) => ({ 'x-forwarded-for': clientIp(lane) })
