const { buildListQuery, formatListResponse } = require('../helpers/query')

const TABLE = 'neighbours'
const PK = 'neighbour_id'
const FILTERS = [
  'device_id', 'device_b', 'port_id', 'port_b',
  'protocol', 'platform', 'version', 'active', 'remote_port_id',
]

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/neighbours', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'neighbours', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
