const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')

const TABLE = 'status'
const PK = 'status_id'
const FILTERS = ['group_id', 'device_id', 'id', 'class', 'event']

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/status', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'status', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/status/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'status')
      }
      return formatSingleResponse(row, 'status')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
