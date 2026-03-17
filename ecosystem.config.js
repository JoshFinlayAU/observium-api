const path = require('path')

module.exports = {
  apps: [{
    name: 'obsapi',
    script: 'src/index.js',
    cwd: __dirname,
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '256M',
    env_file: path.join(__dirname, '.env'),
    // pm2 log handling
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
  }],
}
