const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')

const TABLE = 'storage'
const PK = 'storage_id'
const FILTERS = ['group_id', 'device_id', 'storage_descr']

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/storage', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'storage', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/storage/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'storage')
      }
      return formatSingleResponse(row, 'storage')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
