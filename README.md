# obsapi

Free REST API for Observium. Drop-in replacement for the paid Observium API.

## Quick Start

```bash
# clone wherever you want
git clone <repo> ~/obsapi
cd ~/obsapi
chmod +x deploy.sh
./deploy.sh
```

The deploy script installs pm2, dependencies, creates an API key, and starts the service.
Edit `.env` with your Observium database credentials and restart:

```bash
pm2 restart obsapi
```

## Manual Setup

```bash
npm install
cp .env.example .env
# edit .env
node bin/manage-keys.js add "my-key" --access ro
npm start
```

## Process Management (pm2)

```bash
pm2 status             # check if running
pm2 logs obsapi        # tail logs
pm2 restart obsapi     # restart
pm2 stop obsapi        # stop
pm2 delete obsapi      # remove from pm2
```

The deploy script runs `pm2 save` so the process list survives reboots.
Run `pm2 startup` and follow its instructions to enable boot persistence.

## API Key Management

```bash
node bin/manage-keys.js add "key-name" --access ro   # read-only key
node bin/manage-keys.js add "key-name" --access rw   # read-write key
node bin/manage-keys.js list                         # list all keys
node bin/manage-keys.js set-access <key> rw          # change to read-write
node bin/manage-keys.js set-access <key> ro          # change to read-only
node bin/manage-keys.js disable <key>                # disable a key
node bin/manage-keys.js enable <key>                 # re-enable
node bin/manage-keys.js remove <key>                 # delete
```

Keys are stored in `api-keys.json`. Send `SIGHUP` to the process to reload keys without restart.

## Authentication

All requests require an `X-API-Key` header:

```bash
curl -H "X-API-Key: your-key-here" http://localhost:3000/api/v0/devices/
```

## Endpoints

Base path: `/api/v0`

### GET

| Endpoint | Filters |
|---|---|
| `/devices/` | group, sysName, location, os, version, features, type, status, ignore, disabled |
| `/devices/:id` | by device_id or hostname |
| `/ports/` | location, device_id, group, disabled, deleted, ignore, ifSpeed, ifType, hostname, ifAlias, ifDescr, port_descr_type, errors, alerted, state, cbqos, mac_accounting |
| `/ports/:id` | |
| `/alerts/` | device_id, status, entity_type, entity_id, alert_test_id |
| `/alerts/:id` | |
| `/alert_checks/` | |
| `/alert_checks/:id` | |
| `/address/` | af (4/6), device_id, port_id |
| `/bills/` | |
| `/bills/:id` | |
| `/counters/` | group_id, device_id, counter_id, entity_id, entity_type, entity_state, counter_class, counter_descr, counter_event |
| `/entity/:type/:id` | generic entity lookup |
| `/inventory/` | device_id, os, entPhysicalModelName, entPhysicalSerialNum, entPhysicalDescr, entPhysicalClass, deleted |
| `/mempools/` | group_id, device_id, mempool_descr |
| `/neighbours/` | device_id, device_b, port_id, port_b, protocol, platform, version, active, remote_port_id |
| `/printersupplies/` | group_id, device_id, supply_type, supply_colour, supply_descr |
| `/processors/` | group_id, device_id, processor_descr |
| `/sensors/` | metric, group, group_id, device_id, entity_id, entity_type, sensor_descr, sensor_type, id, event |
| `/status/` | group_id, device_id, id, class, event |
| `/storage/` | group_id, device_id, storage_descr |

### POST

| Endpoint | Description |
|---|---|
| `/devices/` | Add a device (requires `hostname` in body) |

### PUT / PATCH

| Endpoint | Description |
|---|---|
| `/devices/:id` | Update device (disable, ignore) |
| `/alerts/:id` | Ignore alert (ignore_until_ok, ignore_until) |
| `/alert_checks/:id` | Enable/disable checker |

Both `PUT` and `PATCH` methods are accepted on all update endpoints.

**Note:** POST, PUT, PATCH, and DELETE endpoints require a `readwrite` API key. Read-only keys will receive a `403` response.

### DELETE

| Endpoint | Description |
|---|---|
| `/devices/:id` | Delete device and related data |

### Query Parameters

All list endpoints support:
- **`fields`** - comma-separated list of columns to return
- **`pagesize`** - number of results per page
- **`pageno`** - page number (1-indexed)

## Graph API

Returns PNG images generated from Observium's RRD data. Requires `rrdtool` installed on the server.

```bash
curl -H "X-API-Key: your-key" "http://localhost:3000/api/v0/graph?type=port_bits&id=123&from=-1d&to=now&width=800&height=300" > graph.png
```

### Parameters

| Parameter | Required | Description |
|---|---|---|
| `type` | yes | Graph type (e.g. `port_bits`, `device_bits`, `storage_usage`) |
| `id` | yes* | Entity ID. Comma-separated for multi types |
| `device` | yes* | Device ID (for device-level graphs) |
| `from` | no | Start time. AT-style (`-1d`, `-8h`) or UNIX timestamp. Default: `-1d` |
| `to` | no | End time. Default: `now` |
| `period` | no | Duration in seconds (alternative to from/to). e.g. `86400` for 1 day |
| `width` | no | Image width in pixels. Default: `800` |
| `height` | no | Image height in pixels. Default: `300` |
| `legend` | no | Set to `no` to hide legend |
| `title` | no | Custom graph title, or `no` to hide |

*Either `id` or `device` is required depending on graph type.

### Supported Graph Types

| Type | Description |
|---|---|
| `port_bits` | Port traffic in/out (bits/s) |
| `port_errors` | Port errors in/out |
| `port_packets` | Port unicast packets in/out |
| `device_bits` | Aggregate device traffic (all ports) |
| `device_uptime` | Device uptime |
| `device_ping` | Device ping RTT and loss |
| `storage_usage` | Storage used/free |
| `processor_usage` | CPU utilization |
| `mempool_usage` | Memory pool used/free |
| `sensor_*` | Sensor graphs (e.g. `sensor_temperature`, `sensor_voltage`) |
| `multiport_bits` | Multiple ports on one graph (comma-separated IDs) |

### Time Formats

- **AT-style**: `-1d`, `-8h`, `-30m`, `now`
- **UNIX timestamp**: `1629129600`
- **Period**: `period=3600` (last hour), `period=86400` (last day)

## Health Check

```bash
curl http://localhost:3000/health
```

No auth required.

## Configuration

See `.env.example` for all options.

| Variable | Default | Description |
|---|---|---|
| `DB_HOST` | localhost | Observium MySQL host |
| `DB_PORT` | 3306 | MySQL port |
| `DB_USER` | observium | MySQL user |
| `DB_PASS` | | MySQL password |
| `DB_NAME` | observium | Database name |
| `API_HOST` | 0.0.0.0 | Listen address |
| `API_PORT` | 3000 | Listen port |
| `LOG_LEVEL` | info | Log level (trace/debug/info/warn/error) |
| `API_KEYS_FILE` | ./api-keys.json | Path to keys file |
| `RRD_DIR` | /opt/observium/rrd | Path to Observium RRD data directory |
