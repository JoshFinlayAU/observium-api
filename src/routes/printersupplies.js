const { buildListQuery, formatListResponse } = require('../helpers/query')

const TABLE = 'toner'
const PK = 'toner_id'
const FILTERS = ['group_id', 'device_id', 'supply_type', 'supply_colour', 'supply_descr']

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/printersupplies', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'printersupplies', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
