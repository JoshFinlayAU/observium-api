const { buildListQuery, formatListResponse } = require('../helpers/query')

const TABLE = 'entPhysical'
const PK = 'entPhysical_id'
const FILTERS = [
  'device_id', 'os', 'entPhysicalModelName', 'entPhysicalSerialNum',
  'entPhysicalDescr', 'entPhysicalClass', 'deleted',
]

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/inventory', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'inventory', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
