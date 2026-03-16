const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')

const TABLE = 'bills'
const PK = 'bill_id'
const FILTERS = []

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/bills', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'bills', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/bills/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'bill')
      }
      return formatSingleResponse(row, 'bill')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
