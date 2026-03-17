const fastify = require('fastify')
const db = require('./db')
const config = require('./config')
const { authHook } = require('./auth')

const app = fastify({
  logger: {
    level: config.api.logLevel,
  },
})

// decorate with db so route plugins can access it
app.decorate('db', db)

// auth on all /api routes
app.addHook('onRequest', async (request, reply) => {
  // health check doesnt need auth
  if (request.url === '/health') return
  await authHook(request, reply)
})

// health endpoint
app.get('/health', async () => ({ status: 'ok', ts: Date.now() }))

// register all route plugins under /api/v0
const routes = [
  require('./routes/devices'),
  require('./routes/ports'),
  require('./routes/alerts'),
  require('./routes/alert-checks'),
  require('./routes/address'),
  require('./routes/bills'),
  require('./routes/counters'),
  require('./routes/entity'),
  require('./routes/inventory'),
  require('./routes/mempools'),
  require('./routes/neighbours'),
  require('./routes/printersupplies'),
  require('./routes/processors'),
  require('./routes/sensors'),
  require('./routes/status'),
  require('./routes/storage'),
  require('./routes/graphs'),
]

for (const route of routes) {
  app.register(route, { prefix: '/api/v0' })
}

// graceful shutdown
const shutdown = async (signal) => {
  app.log.info(`got ${signal}, shutting down`)
  await app.close()
  await db.destroy()
  process.exit(0)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

// go
app.listen({ host: config.api.host, port: config.api.port }, (err, address) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }
  app.log.info(`obsapi listening on ${address}`)
})
