const { buildListQuery, formatListResponse } = require('../helpers/query')

const TABLE = 'mempools'
const PK = 'mempool_id'
const FILTERS = ['group_id', 'device_id', 'mempool_descr']

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/mempools', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'mempools', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
