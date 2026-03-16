const { buildListQuery, formatListResponse } = require('../helpers/query')

const FILTERS = ['device_id', 'port_id']

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/address', async (request, reply) => {
    try {
      const af = request.query.af
      let table = 'ipv4_addresses'
      if (af === '6' || af === 'ipv6') {
        table = 'ipv6_addresses'
      }

      const rows = await buildListQuery(db, table, {
        queryParams: request.query,
        allowedFilters: FILTERS,
      })
      return {
        status: 'ok',
        count: rows.length,
        addresses: rows,
      }
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })
}

module.exports = routes
