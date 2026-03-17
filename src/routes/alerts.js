const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')
const { requireWrite } = require('../auth')

const TABLE = 'alert_table'
const PK = 'alert_table_id'
const FILTERS = ['device_id', 'alert_status', 'entity_type', 'entity_id', 'alert_test_id']

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/alerts', async (request, reply) => {
    try {
      // map "status" param to "alert_status" column
      if (request.query.status) {
        request.query.alert_status = request.query.status
        delete request.query.status
      }
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'alerts', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/alerts/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'alert')
      }
      return formatSingleResponse(row, 'alert')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  // update alert (ignore)
  async function updateAlert(request, reply) {
    if (!requireWrite(request, reply)) return
    try {
      const { id } = request.params
      const body = request.body || {}

      const allowedUpdates = ['ignore_until_ok', 'ignore_until']
      const updates = {}
      for (const f of allowedUpdates) {
        if (body[f] !== undefined) updates[f] = body[f]
      }

      if (Object.keys(updates).length === 0) {
        reply.code(400)
        return { status: 'error', message: 'nothing to update' }
      }

      const affected = await db(TABLE).where(PK, id).update(updates)
      if (affected === 0) {
        reply.code(404)
        return { status: 'error', message: 'alert not found' }
      }

      return { status: 'updated', message: `Alert ${id} updated.` }
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'failed to update alert' })
    }
  }
  fastify.put('/alerts/:id', updateAlert)
  fastify.patch('/alerts/:id', updateAlert)
}

module.exports = routes
