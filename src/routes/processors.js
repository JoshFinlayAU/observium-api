const { buildListQuery, formatListResponse } = require('../helpers/query')

const TABLE = 'processors'
const PK = 'processor_id'
const FILTERS = ['group_id', 'device_id', 'processor_descr']

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/processors', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'processors', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
