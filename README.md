# ktxapi

Free REST API for Observium. Drop-in replacement for the paid Observium API.

## Quick Start

```bash
# clone and deploy
git clone <repo> /opt/ktxapi
cd /opt/ktxapi
chmod +x deploy.sh
./deploy.sh
```

Edit `.env` with your Observium database credentials, then:

```bash
sudo systemctl start ktxapi
```

## Manual Setup

```bash
npm install
cp .env.example .env
# edit .env
node bin/manage-keys.js add "my-key"
npm start
```

## API Key Management

```bash
node bin/manage-keys.js add "key-name"    # create new key
node bin/manage-keys.js list              # list all keys
node bin/manage-keys.js disable <key>     # disable a key
node bin/manage-keys.js enable <key>      # re-enable
node bin/manage-keys.js remove <key>      # delete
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

### PUT

| Endpoint | Description |
|---|---|
| `/devices/:id` | Update device (disable, ignore) |
| `/alerts/:id` | Ignore alert (ignore_until_ok, ignore_until) |
| `/alert_checks/:id` | Enable/disable checker |

### DELETE

| Endpoint | Description |
|---|---|
| `/devices/:id` | Delete device and related data |

### Query Parameters

All list endpoints support:
- **`fields`** - comma-separated list of columns to return
- **`pagesize`** - number of results per page
- **`pageno`** - page number (1-indexed)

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
