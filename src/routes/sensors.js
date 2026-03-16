const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')

const TABLE = 'sensors'
const PK = 'sensor_id'
const FILTERS = [
  'metric', 'group', 'group_id', 'device_id', 'entity_id',
  'entity_type', 'sensor_descr', 'sensor_type', 'id', 'event',
]

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/sensors', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'sensors', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/sensors/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'sensor')
      }
      return formatSingleResponse(row, 'sensor')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
