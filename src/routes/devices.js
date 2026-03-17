const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')
const { requireWrite } = require('../auth')

const TABLE = 'devices'
const PK = 'device_id'
const FILTERS = ['group', 'sysName', 'location', 'os', 'version', 'features', 'type', 'status', 'ignore', 'disabled']

async function routes(fastify) {
  const db = fastify.db

  // list devices
  fastify.get('/devices', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'devices', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  // get single device by id or hostname
  fastify.get('/devices/:id', async (request, reply) => {
    try {
      const { id } = request.params
      let row
      if (/^\d+$/.test(id)) {
        row = await db(TABLE).where(PK, id).first()
      } else {
        row = await db(TABLE).where('hostname', id).first()
      }
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'device')
      }
      return formatSingleResponse(row, 'device')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  // add device
  fastify.post('/devices', async (request, reply) => {
    if (!requireWrite(request, reply)) return
    try {
      const body = request.body || {}
      if (!body.hostname) {
        reply.code(400)
        return { status: 'error', message: 'hostname is required' }
      }

      // check if already exists
      const existing = await db(TABLE).where('hostname', body.hostname).first()
      if (existing) {
        reply.code(409)
        return { status: 'error', message: 'device already exists' }
      }

      const allowedFields = [
        'hostname', 'snmp_disable', 'snmp_version', 'snmp_port', 'snmp_timeout',
        'snmp_community', 'snmp_authlevel', 'snmp_authname', 'snmp_authpass',
        'snmp_authalgo', 'snmp_cryptopass', 'snmp_cryptoalgo',
      ]

      const insert = {}
      for (const f of allowedFields) {
        if (body[f] !== undefined) insert[f] = body[f]
      }

      const [deviceId] = await db(TABLE).insert(insert)
      return { status: 'ok', device_id: deviceId }
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'failed to add device' })
    }
  })

  // update device (PUT or PATCH)
  async function updateDevice(request, reply) {
    if (!requireWrite(request, reply)) return
    try {
      const { id } = request.params
      const body = request.body || {}

      const allowedUpdates = ['disable', 'ignore', 'disabled', 'ignore_until']
      const updates = {}
      for (const f of allowedUpdates) {
        if (body[f] !== undefined) updates[f] = body[f]
      }

      if (Object.keys(updates).length === 0) {
        reply.code(400)
        return { status: 'error', message: 'nothing to update' }
      }

      const affected = await db(TABLE).where(PK, id).update(updates)
      if (affected === 0) {
        reply.code(404)
        return { status: 'error', message: 'device not found' }
      }

      return { status: 'updated', message: `Device ${id} updated.` }
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'failed to update device' })
    }
  }
  fastify.put('/devices/:id', updateDevice)
  fastify.patch('/devices/:id', updateDevice)

  // delete device
  fastify.delete('/devices/:id', async (request, reply) => {
    if (!requireWrite(request, reply)) return
    try {
      const { id } = request.params

      const device = await db(TABLE).where(PK, id).first()
      if (!device) {
        reply.code(404)
        return { status: 'error', message: 'device not found' }
      }

      // clean up related data
      const relatedTables = [
        'alert_table', 'ports', 'sensors', 'mempools', 'storage',
        'processors', 'counters', 'entPhysical', 'neighbours',
        'device_graphs', 'eventlog', 'vlans',
      ]

      for (const t of relatedTables) {
        try {
          await db(t).where('device_id', id).del()
        } catch (_) {
          // table might not exist, thats fine
        }
      }

      await db(TABLE).where(PK, id).del()

      return {
        status: 'ok',
        message: 'Device Deleted',
        hostname: device.hostname,
      }
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'failed to delete device' })
    }
  })
}

module.exports = routes
