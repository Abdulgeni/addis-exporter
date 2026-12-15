import { getPayload } from 'payload'
import config from '../payload.config'
import { seed } from './index'

const payload = await getPayload({ config })
await seed(payload)
payload.logger.info('seed: done')
process.exit(0)
