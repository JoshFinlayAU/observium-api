const { buildListQuery, formatListResponse, formatSingleResponse } = require('../helpers/query')
const { requireWrite } = require('../auth')

const TABLE = 'alert_tests'
const PK = 'alert_test_id'
const FILTERS = []

async function routes(fastify) {
  const db = fastify.db

  fastify.get('/alert_checks', async (request, reply) => {
    try {
      const rows = await buildListQuery(db, TABLE, {
        queryParams: request.query,
        allowedFilters: FILTERS,
        primaryKey: PK,
      })
      return formatListResponse(rows, 'alert_checks', PK)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  fastify.get('/alert_checks/:id', async (request, reply) => {
    try {
      const row = await db(TABLE).where(PK, request.params.id).first()
      if (!row) {
        reply.code(404)
        return formatSingleResponse(null, 'alert_check')
      }
      return formatSingleResponse(row, 'alert_check')
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'db query failed' })
    }
  })

  // enable/disable checker
  async function updateChecker(request, reply) {
    if (!requireWrite(request, reply)) return
    try {
      const { id } = request.params
      const body = request.body || {}

      if (body.enable === undefined && body.enabled === undefined) {
        reply.code(400)
        return { status: 'error', message: 'must provide enable field' }
      }

      const val = body.enable !== undefined ? body.enable : body.enabled
      const affected = await db(TABLE).where(PK, id).update({ enable: val })

      if (affected === 0) {
        reply.code(404)
        return { status: 'error', message: 'alert checker not found' }
      }

      return { status: 'updated', message: `Alert checker ${id} updated.` }
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'failed to update alert checker' })
    }
  }
  fastify.put('/alert_checks/:id', updateChecker)
  fastify.patch('/alert_checks/:id', updateChecker)
}

module.exports = routes
