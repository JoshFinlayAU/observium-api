const { execFile } = require('child_process')
const path = require('path')
const fs = require('fs')
const config = require('../config')

// try multiple rrd filename patterns, return first that exists
function resolveRrd(hostname, patterns) {
  for (const p of patterns) {
    const full = path.join(config.rrdDir, hostname, p)
    if (fs.existsSync(full)) return full
  }
  return null
}

// run rrdtool graph and return png buffer
function rrdGraph(args) {
  return new Promise((resolve, reject) => {
    execFile('rrdtool', ['graph', '-', ...args], {
      maxBuffer: 10 * 1024 * 1024,
      encoding: 'buffer',
    }, (err, stdout, stderr) => {
      if (err) {
        const msg = stderr ? stderr.toString() : err.message
        return reject(new Error(msg))
      }
      resolve(stdout)
    })
  })
}

// parse time params into rrdtool --start/--end args
function timeArgs(query) {
  if (query.period) {
    const secs = parseInt(query.period, 10)
    if (secs > 0) return ['--start', `end-${secs}s`, '--end', 'now']
  }
  return [
    '--start', query.from || '-1d',
    '--end', query.to || 'now',
  ]
}

// common rrdtool args shared by all graph types
function commonArgs(query) {
  const w = parseInt(query.width, 10) || 800
  const h = parseInt(query.height, 10) || 300

  const args = [
    '--imgformat', 'PNG',
    '--width', String(w),
    '--height', String(h),
    '--full-size-mode',
    '--border', '0',
    '--slope-mode',
    // colors
    '--color', 'BACK#FFFFFF',
    '--color', 'CANVAS#FFFFFF',
    '--color', 'GRID#E5E5E5',
    '--color', 'MGRID#BDBDBD',
    '--color', 'FONT#333333',
    '--color', 'ARROW#333333',
    '--color', 'FRAME#FFFFFF',
    // font
    '--font', 'DEFAULT:8:DejaVuSansMono',
    '--font', 'TITLE:10:DejaVuSans',
    ...timeArgs(query),
  ]

  if (query.legend === 'no') args.push('--no-legend')
  if (query.title && query.title !== 'no') args.push('--title', query.title)

  return args
}

// --- graph type definitions ---
// each returns an array of rrdtool DEF/CDEF/AREA/LINE/GPRINT args
// or null if rrd file not found

const GRAPH_TYPES = {

  port_bits: {
    entity: 'port',
    lookup: async (db, query) => {
      const port = await db('ports').where('port_id', query.id).first()
      if (!port) return null
      const device = await db('devices').where('device_id', port.device_id).first()
      if (!device) return null
      return { port, device }
    },
    build: (data) => {
      const { port, device } = data
      const rrd = resolveRrd(device.hostname, [
        `port-id${port.port_id}.rrd`,
        `port-${port.ifIndex}.rrd`,
      ])
      if (!rrd) return null
      return [
        `DEF:in_oct=${rrd}:INOCTETS:AVERAGE`,
        `DEF:out_oct=${rrd}:OUTOCTETS:AVERAGE`,
        `DEF:in_oct_max=${rrd}:INOCTETS:MAX`,
        `DEF:out_oct_max=${rrd}:OUTOCTETS:MAX`,
        'CDEF:inbits=in_oct,8,*',
        'CDEF:outbits=out_oct,8,*',
        'CDEF:outbits_neg=outbits,-1,*',
        'CDEF:inbits_max=in_oct_max,8,*',
        'CDEF:outbits_max=out_oct_max,8,*',
        'AREA:inbits#92B73F:In ',
        'LINE1:inbits#6B9430',
        'GPRINT:inbits:LAST: Cur\\:%7.2lf%s',
        'GPRINT:inbits:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:inbits_max:MAX: Max\\:%7.2lf%s\\n',
        'AREA:outbits_neg#42A5F5:Out',
        'LINE1:outbits_neg#2196F3',
        'GPRINT:outbits:LAST: Cur\\:%7.2lf%s',
        'GPRINT:outbits:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:outbits_max:MAX: Max\\:%7.2lf%s\\n',
      ]
    },
  },

  port_errors: {
    entity: 'port',
    lookup: async (db, query) => {
      const port = await db('ports').where('port_id', query.id).first()
      if (!port) return null
      const device = await db('devices').where('device_id', port.device_id).first()
      if (!device) return null
      return { port, device }
    },
    build: (data) => {
      const { port, device } = data
      const rrd = resolveRrd(device.hostname, [
        `port-id${port.port_id}.rrd`,
        `port-${port.ifIndex}.rrd`,
      ])
      if (!rrd) return null
      return [
        `DEF:inerr=${rrd}:INERRORS:AVERAGE`,
        `DEF:outerr=${rrd}:OUTERRORS:AVERAGE`,
        'CDEF:outerr_neg=outerr,-1,*',
        'AREA:inerr#FF6B6B:Errors In ',
        'LINE1:inerr#E53935',
        'GPRINT:inerr:LAST: Cur\\:%7.2lf%s',
        'GPRINT:inerr:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:inerr:MAX: Max\\:%7.2lf%s\\n',
        'AREA:outerr_neg#FFB74D:Errors Out',
        'LINE1:outerr_neg#FB8C00',
        'GPRINT:outerr:LAST: Cur\\:%7.2lf%s',
        'GPRINT:outerr:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:outerr:MAX: Max\\:%7.2lf%s\\n',
      ]
    },
  },

  port_packets: {
    entity: 'port',
    lookup: async (db, query) => {
      const port = await db('ports').where('port_id', query.id).first()
      if (!port) return null
      const device = await db('devices').where('device_id', port.device_id).first()
      if (!device) return null
      return { port, device }
    },
    build: (data) => {
      const { port, device } = data
      const rrd = resolveRrd(device.hostname, [
        `port-id${port.port_id}.rrd`,
        `port-${port.ifIndex}.rrd`,
      ])
      if (!rrd) return null
      return [
        `DEF:inpkts=${rrd}:INUCASTPKTS:AVERAGE`,
        `DEF:outpkts=${rrd}:OUTUCASTPKTS:AVERAGE`,
        'CDEF:outpkts_neg=outpkts,-1,*',
        'AREA:inpkts#92B73F:Pkts In ',
        'LINE1:inpkts#6B9430',
        'GPRINT:inpkts:LAST: Cur\\:%7.2lf%s',
        'GPRINT:inpkts:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:inpkts:MAX: Max\\:%7.2lf%s\\n',
        'AREA:outpkts_neg#42A5F5:Pkts Out',
        'LINE1:outpkts_neg#2196F3',
        'GPRINT:outpkts:LAST: Cur\\:%7.2lf%s',
        'GPRINT:outpkts:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:outpkts:MAX: Max\\:%7.2lf%s\\n',
      ]
    },
  },

  device_bits: {
    entity: 'device',
    lookup: async (db, query) => {
      const deviceId = query.device || query.id
      const device = await db('devices').where('device_id', deviceId).first()
      if (!device) return null
      const ports = await db('ports').where('device_id', deviceId)
        .whereNot('deleted', 1)
        .select('port_id', 'ifIndex')
      return { device, ports }
    },
    build: (data) => {
      const { device, ports } = data
      if (!ports.length) return null

      const defs = []
      const cdefs_in = []
      const cdefs_out = []

      let count = 0
      for (const port of ports) {
        const rrd = resolveRrd(device.hostname, [
          `port-id${port.port_id}.rrd`,
          `port-${port.ifIndex}.rrd`,
        ])
        if (!rrd) continue
        const tag = `p${count}`
        defs.push(`DEF:${tag}_in=${rrd}:INOCTETS:AVERAGE`)
        defs.push(`DEF:${tag}_out=${rrd}:OUTOCTETS:AVERAGE`)
        cdefs_in.push(`${tag}_in`)
        cdefs_out.push(`${tag}_out`)
        count++
      }

      if (count === 0) return null

      // sum all ports: a,b,+,c,+,...
      let inExpr = cdefs_in[0]
      for (let i = 1; i < cdefs_in.length; i++) {
        inExpr += `,${cdefs_in[i]},+`
      }
      let outExpr = cdefs_out[0]
      for (let i = 1; i < cdefs_out.length; i++) {
        outExpr += `,${cdefs_out[i]},+`
      }

      return [
        ...defs,
        `CDEF:total_in=${inExpr}`,
        `CDEF:total_out=${outExpr}`,
        'CDEF:inbits=total_in,8,*',
        'CDEF:outbits=total_out,8,*',
        'CDEF:outbits_neg=outbits,-1,*',
        'AREA:inbits#92B73F:In ',
        'LINE1:inbits#6B9430',
        'GPRINT:inbits:LAST: Cur\\:%7.2lf%s',
        'GPRINT:inbits:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:inbits:MAX: Max\\:%7.2lf%s\\n',
        'AREA:outbits_neg#42A5F5:Out',
        'LINE1:outbits_neg#2196F3',
        'GPRINT:outbits:LAST: Cur\\:%7.2lf%s',
        'GPRINT:outbits:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:outbits:MAX: Max\\:%7.2lf%s\\n',
      ]
    },
  },

  storage_usage: {
    entity: 'storage',
    lookup: async (db, query) => {
      const storage = await db('storage').where('storage_id', query.id).first()
      if (!storage) return null
      const device = await db('devices').where('device_id', storage.device_id).first()
      if (!device) return null
      return { storage, device }
    },
    build: (data) => {
      const { storage, device } = data
      const rrd = resolveRrd(device.hostname, [
        `storage-${storage.storage_mib}-${storage.storage_index}.rrd`,
        `storage-${storage.storage_descr}.rrd`,
      ])
      if (!rrd) return null
      return [
        `DEF:used=${rrd}:used:AVERAGE`,
        `DEF:free=${rrd}:free:AVERAGE`,
        'CDEF:total=used,free,+',
        'CDEF:perc=used,total,/,100,*',
        'AREA:used#42A5F5:Used',
        'GPRINT:used:LAST: Cur\\:%7.2lf%s',
        'GPRINT:used:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:used:MAX: Max\\:%7.2lf%s\\n',
        'LINE1:total#E0E0E0:Total',
        'GPRINT:total:LAST: Cur\\:%7.2lf%s\\n',
        'GPRINT:perc:LAST:Usage\\: %5.1lf%%\\n',
      ]
    },
  },

  processor_usage: {
    entity: 'processor',
    lookup: async (db, query) => {
      const proc = await db('processors').where('processor_id', query.id).first()
      if (!proc) return null
      const device = await db('devices').where('device_id', proc.device_id).first()
      if (!device) return null
      return { proc, device }
    },
    build: (data) => {
      const { proc, device } = data
      const rrd = resolveRrd(device.hostname, [
        `processor-${proc.processor_type}-${proc.processor_index}.rrd`,
        `processor-${proc.processor_id}.rrd`,
      ])
      if (!rrd) return null
      return [
        `DEF:usage=${rrd}:usage:AVERAGE`,
        'AREA:usage#7CB342:CPU %',
        'LINE1:usage#558B2F',
        'GPRINT:usage:LAST: Cur\\:%5.1lf%%',
        'GPRINT:usage:AVERAGE: Avg\\:%5.1lf%%',
        'GPRINT:usage:MAX: Max\\:%5.1lf%%\\n',
        'HRULE:100#FF0000',
      ]
    },
  },

  mempool_usage: {
    entity: 'mempool',
    lookup: async (db, query) => {
      const mem = await db('mempools').where('mempool_id', query.id).first()
      if (!mem) return null
      const device = await db('devices').where('device_id', mem.device_id).first()
      if (!device) return null
      return { mem, device }
    },
    build: (data) => {
      const { mem, device } = data
      const rrd = resolveRrd(device.hostname, [
        `mempool-${mem.mempool_type}-${mem.mempool_index}.rrd`,
        `mempool-${mem.mempool_id}.rrd`,
      ])
      if (!rrd) return null
      return [
        `DEF:used=${rrd}:used:AVERAGE`,
        `DEF:free=${rrd}:free:AVERAGE`,
        'CDEF:total=used,free,+',
        'CDEF:perc=used,total,/,100,*',
        'AREA:used#AB47BC:Used',
        'LINE1:used#7B1FA2',
        'GPRINT:used:LAST: Cur\\:%7.2lf%s',
        'GPRINT:used:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:used:MAX: Max\\:%7.2lf%s\\n',
        'LINE1:total#E0E0E0:Total',
        'GPRINT:total:LAST: Cur\\:%7.2lf%s\\n',
      ]
    },
  },

  device_uptime: {
    entity: 'device',
    lookup: async (db, query) => {
      const deviceId = query.device || query.id
      const device = await db('devices').where('device_id', deviceId).first()
      if (!device) return null
      return { device }
    },
    build: (data) => {
      const { device } = data
      const rrd = resolveRrd(device.hostname, ['uptime.rrd'])
      if (!rrd) return null
      return [
        `DEF:uptime=${rrd}:uptime:AVERAGE`,
        'CDEF:days=uptime,86400,/',
        'AREA:days#66BB6A:Uptime (days)',
        'LINE1:days#388E3C',
        'GPRINT:days:LAST: Cur\\:%7.2lf',
        'GPRINT:days:AVERAGE: Avg\\:%7.2lf',
        'GPRINT:days:MAX: Max\\:%7.2lf\\n',
      ]
    },
  },

  device_ping: {
    entity: 'device',
    lookup: async (db, query) => {
      const deviceId = query.device || query.id
      const device = await db('devices').where('device_id', deviceId).first()
      if (!device) return null
      return { device }
    },
    build: (data) => {
      const { device } = data
      const rrd = resolveRrd(device.hostname, ['ping.rrd', 'ping-perf.rrd'])
      if (!rrd) return null
      return [
        `DEF:ping=${rrd}:ping:AVERAGE`,
        `DEF:loss=${rrd}:loss:AVERAGE`,
        'AREA:ping#42A5F5:RTT (ms) ',
        'LINE1:ping#1E88E5',
        'GPRINT:ping:LAST: Cur\\:%7.2lf',
        'GPRINT:ping:AVERAGE: Avg\\:%7.2lf',
        'GPRINT:ping:MAX: Max\\:%7.2lf\\n',
        'LINE2:loss#E53935:Loss (%)  ',
        'GPRINT:loss:LAST: Cur\\:%7.2lf',
        'GPRINT:loss:AVERAGE: Avg\\:%7.2lf',
        'GPRINT:loss:MAX: Max\\:%7.2lf\\n',
      ]
    },
  },

  // generic sensor graph - handles sensor_temperature, sensor_voltage, etc
  _sensor: {
    entity: 'sensor',
    lookup: async (db, query, sensorClass) => {
      const sensor = await db('sensors').where('sensor_id', query.id).first()
      if (!sensor) return null
      const device = await db('devices').where('device_id', sensor.device_id).first()
      if (!device) return null
      return { sensor, device }
    },
    build: (data) => {
      const { sensor, device } = data
      const rrd = resolveRrd(device.hostname, [
        `sensor-${sensor.sensor_class}-${sensor.sensor_type}-${sensor.sensor_index}.rrd`,
        `sensor-${sensor.sensor_class}-${sensor.sensor_id}.rrd`,
      ])
      if (!rrd) return null
      return [
        `DEF:val=${rrd}:sensor:AVERAGE`,
        `DEF:val_max=${rrd}:sensor:MAX`,
        `DEF:val_min=${rrd}:sensor:MIN`,
        'AREA:val#42A5F5:Value',
        'LINE1:val#1E88E5',
        'GPRINT:val:LAST: Cur\\:%7.2lf%s',
        'GPRINT:val:AVERAGE: Avg\\:%7.2lf%s',
        'GPRINT:val_max:MAX: Max\\:%7.2lf%s\\n',
      ]
    },
  },
}

// resolve graph type - handles sensor_* wildcard types
function getGraphDef(type) {
  if (GRAPH_TYPES[type]) return GRAPH_TYPES[type]

  // sensor_temperature, sensor_voltage, etc -> _sensor
  if (type.startsWith('sensor_')) return GRAPH_TYPES._sensor

  return null
}

// handle multi-entity graph types (multiport_bits etc)
async function buildMultiGraph(db, type, query) {
  // multiport_bits, multiport_errors etc
  const match = type.match(/^multi(\w+)_(\w+)$/)
  if (!match) return null

  const entityType = match[1]  // port
  const graphSuffix = match[2] // bits

  const baseType = `${entityType}_${graphSuffix}`
  const def = getGraphDef(baseType)
  if (!def) return null

  const ids = (query.id || '').split(',').map(s => s.trim()).filter(Boolean)
  if (!ids.length) return null

  const colors = [
    '#42A5F5', '#66BB6A', '#FFA726', '#AB47BC', '#EF5350',
    '#26C6DA', '#D4E157', '#FF7043', '#8D6E63', '#78909C',
    '#5C6BC0', '#EC407A', '#29B6F6', '#9CCC65', '#FFCA28',
  ]

  const allDefs = []
  const allGraphs = []

  for (let i = 0; i < ids.length; i++) {
    const subQuery = { ...query, id: ids[i] }
    const data = await def.lookup(db, subQuery)
    if (!data) continue

    const entity = data[entityType] || data.port || data.device
    const device = data.device
    const rrd = resolveRrd(device.hostname, [
      `port-id${entity.port_id}.rrd`,
      `port-${entity.ifIndex}.rrd`,
    ])
    if (!rrd) continue

    const color = colors[i % colors.length]
    const tag = `e${i}`
    const label = entity.ifDescr || entity.port_label || `#${ids[i]}`

    if (graphSuffix === 'bits') {
      allDefs.push(`DEF:${tag}_in=${rrd}:INOCTETS:AVERAGE`)
      allDefs.push(`DEF:${tag}_out=${rrd}:OUTOCTETS:AVERAGE`)
      allDefs.push(`CDEF:${tag}_inb=${tag}_in,8,*`)
      allDefs.push(`CDEF:${tag}_outb=${tag}_out,8,*`)
      allGraphs.push(`LINE1.5:${tag}_inb${color}:${label} In`)
      allGraphs.push(`GPRINT:${tag}_inb:LAST: Cur\\:%7.2lf%s`)
      allGraphs.push(`GPRINT:${tag}_inb:AVERAGE: Avg\\:%7.2lf%s\\n`)
    }
  }

  if (!allDefs.length) return null
  return [...allDefs, ...allGraphs]
}

module.exports = {
  resolveRrd,
  rrdGraph,
  commonArgs,
  getGraphDef,
  buildMultiGraph,
  GRAPH_TYPES,
}
