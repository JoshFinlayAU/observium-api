const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')

const TABLE = 'ports'
const PK = 'port_id'
const FILTERS = [
  'location', 'device_id', 'group', 'disabled', 'deleted', 'ignore',
  'ifSpeed', 'ifType', 'hostname', 'ifAlias', 'ifDescr',
  'port_descr_type', 'errors', 'alerted', 'state', 'cbqos', 'mac_accounting',
]

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/ports', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'ports', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/ports/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'port')
      }
      return formatSingleResponse(row, 'port')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
