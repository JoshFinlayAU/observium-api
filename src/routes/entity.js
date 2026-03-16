const { formatSingleResponse } = require('../helpers/query')

// generic entity lookup - maps entity type to table/pk
const ENTITY_MAP = {
  device:    { table: 'devices',    pk: 'device_id' },
  port:      { table: 'ports',      pk: 'port_id' },
  sensor:    { table: 'sensors',    pk: 'sensor_id' },
  mempool:   { table: 'mempools',   pk: 'mempool_id' },
  storage:   { table: 'storage',    pk: 'storage_id' },
  processor: { table: 'processors', pk: 'processor_id' },
  counter:   { table: 'counters',   pk: 'counter_id' },
  status:    { table: 'status',     pk: 'status_id' },
  bill:      { table: 'bills',      pk: 'bill_id' },
  toner:     { table: 'toner',      pk: 'toner_id' },
}

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/entity/:entityType/:entityId', async (request, reply) => {
    try {
      const { entityType, entityId } = request.params
      const mapping = ENTITY_MAP[entityType]

      if (!mapping) {
        reply.code(400)
        return { status: 'error', message: `unknown entity type: ${entityType}` }
      }

      const row = await db(mapping.table).where(mapping.pk, entityId).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, entityType)
      }
      return formatSingleResponse(row, entityType)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
