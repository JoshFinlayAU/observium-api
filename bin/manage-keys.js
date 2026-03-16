#!/usr/bin/env node

const fs = require('fs')
const path = require('path')
const { v4: uuidv4 } = require('uuid')
const { program } = require('commander')

// figure out where keys file is
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') })
const keysFile = path.resolve(process.env.API_KEYS_FILE || path.join(__dirname, '..', 'api-keys.json'))

function loadKeys() {
  try {
    return JSON.parse(fs.readFileSync(keysFile, 'utf8'))
  } catch (_) {
    return []
  }
}

function saveKeys(keys) {
  fs.writeFileSync(keysFile, JSON.stringify(keys, null, 2), 'utf8')
}

program
  .name('ktxapi-keys')
  .description('manage ktxapi api keys')
  .version('1.0.0')

program
  .command('list')
  .description('list all api keys')
  .action(() => {
    const keys = loadKeys()
    if (keys.length === 0) {
      console.log('no keys configured')
      return
    }
    for (const k of keys) {
      const status = k.enabled === false ? 'DISABLED' : 'ACTIVE'
      console.log(`  ${k.key}  ${k.name || '(unnamed)'}  [${status}]`)
    }
  })

program
  .command('add')
  .description('create a new api key')
  .argument('[name]', 'friendly name for the key')
  .action((name) => {
    const keys = loadKeys()
    const key = uuidv4()
    keys.push({ key, name: name || null, enabled: true, created: new Date().toISOString() })
    saveKeys(keys)
    console.log(`created key: ${key}`)
  })

program
  .command('remove')
  .description('remove an api key')
  .argument('<key>', 'the api key to remove')
  .action((key) => {
    let keys = loadKeys()
    const before = keys.length
    keys = keys.filter(k => k.key !== key)
    if (keys.length === before) {
      console.log('key not found')
      process.exit(1)
    }
    saveKeys(keys)
    console.log('key removed')
  })

program
  .command('disable')
  .description('disable an api key without removing it')
  .argument('<key>', 'the api key to disable')
  .action((key) => {
    const keys = loadKeys()
    const found = keys.find(k => k.key === key)
    if (!found) {
      console.log('key not found')
      process.exit(1)
    }
    found.enabled = false
    saveKeys(keys)
    console.log('key disabled')
  })

program
  .command('enable')
  .description('re-enable a disabled api key')
  .argument('<key>', 'the api key to enable')
  .action((key) => {
    const keys = loadKeys()
    const found = keys.find(k => k.key === key)
    if (!found) {
      console.log('key not found')
      process.exit(1)
    }
    found.enabled = true
    saveKeys(keys)
    console.log('key enabled')
  })

program.parse()
