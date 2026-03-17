const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })

module.exports = {
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'observium',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'observium',
  },
  api: {
    host: process.env.API_HOST || '0.0.0.0',
    port: parseInt(process.env.API_PORT, 10) || 3000,
    logLevel: process.env.LOG_LEVEL || 'info',
  },
  keysFile: path.resolve(process.env.API_KEYS_FILE || path.join(__dirname, '..', 'api-keys.json')),
  rrdDir: process.env.RRD_DIR || '/opt/observium/rrd',
}
