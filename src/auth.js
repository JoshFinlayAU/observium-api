const fs = require('fs')
const config = require('./config')

let keys = []

function loadKeys() {
  try {
    const raw = fs.readFileSync(config.keysFile, 'utf8')
    keys = JSON.parse(raw)
  } catch (err) {
    keys = []
  }
}

// load once on startup
loadKeys()

// reload on SIGHUP so you dont have to restart
process.on('SIGHUP', () => {
  loadKeys()
  console.log('reloaded api keys')
})

async function authHook(request, reply) {
  const apiKey = request.headers['x-api-key']
  if (!apiKey) {
    reply.code(401).send({ status: 'error', message: 'missing api key' })
    return
  }

  const match = keys.find(k => k.key === apiKey && k.enabled !== false)
  if (!match) {
    reply.code(403).send({ status: 'error', message: 'invalid or disabled api key' })
    return
  }

  // stick key info on the request if routes need it
  request.apiKeyInfo = match
}

module.exports = { authHook, loadKeys }
