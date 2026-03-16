const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')

const TABLE = 'counters'
const PK = 'counter_id'
const FILTERS = [
  'group_id', 'device_id', 'counter_id', 'entity_id', 'entity_type',
  'entity_state', 'counter_class', 'counter_descr', 'counter_event',
]

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/counters', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'counters', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/counters/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'counter')
      }
      return formatSingleResponse(row, 'counter')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
