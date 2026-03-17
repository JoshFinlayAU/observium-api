const { commonArgs, rrdGraph, getGraphDef, buildMultiGraph } = require('../helpers/graphs')

async function routes(fastify) {
  const db = fastify.db

  // GET /graph - returns PNG image
  fastify.get('/graph', async (request, reply) => {
    try {
      const q = request.query

      if (!q.type) {
        reply.code(400)
        return { status: 'error', message: 'type parameter is required' }
      }

      // check for multi-entity types first
      let graphDefs
      if (q.type.startsWith('multi')) {
        graphDefs = await buildMultiGraph(db, q.type, q)
      } else {
        const def = getGraphDef(q.type)
        if (!def) {
          reply.code(400)
          return { status: 'error', message: `unknown graph type: ${q.type}` }
        }

        if (!q.id && !q.device) {
          reply.code(400)
          return { status: 'error', message: 'id or device parameter is required' }
        }

        const data = await def.lookup(db, q)
        if (!data) {
          reply.code(404)
          return { status: 'error', message: 'entity not found' }
        }

        graphDefs = def.build(data)
      }

      if (!graphDefs) {
        reply.code(404)
        return { status: 'error', message: 'rrd data not found for this entity' }
      }

      const args = [...commonArgs(q), ...graphDefs]
      const png = await rrdGraph(args)

      reply.type('image/png')
      return reply.send(png)
    } catch (err) {
      request.log.error(err)
      reply.code(500).send({ status: 'error', message: 'graph generation failed: ' + err.message })
    }
  })
}

module.exports = routes
