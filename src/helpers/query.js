// query builder helpers for filtering, pagination, field selection

function applyFilters(qb, queryParams, allowedFilters) {
  for (const key of allowedFilters) {
    if (queryParams[key] !== undefined && queryParams[key] !== '') {
      qb.where(key, queryParams[key])
    }
  }
  return qb
}

function applyPagination(qb, queryParams) {
  const pagesize = parseInt(queryParams.pagesize, 10)
  const pageno = parseInt(queryParams.pageno, 10)

  if (pagesize > 0) {
    qb.limit(pagesize)
    if (pageno > 0) {
      qb.offset((pageno - 1) * pagesize)
    }
  }

  return qb
}

function applyFields(qb, queryParams) {
  if (queryParams.fields) {
    const cols = queryParams.fields.split(',').map(f => f.trim()).filter(Boolean)
    if (cols.length > 0) {
      qb.select(cols)
    }
  }
  return qb
}

// the big one - builds a full list query with all the bells and whistles
function buildListQuery(db, table, { queryParams = {}, allowedFilters = [], primaryKey = 'id' } = {}) {
  let qb = db(table)
  applyFilters(qb, queryParams, allowedFilters)
  applyFields(qb, queryParams)
  applyPagination(qb, queryParams)
  return qb
}

// format list response to match observium style (keyed by PK)
function formatListResponse(rows, entityName, primaryKey) {
  const keyed = {}
  for (const row of rows) {
    keyed[row[primaryKey]] = row
  }
  return {
    status: 'ok',
    count: rows.length,
    [entityName]: keyed,
  }
}

function formatSingleResponse(row, entityName) {
  if (!row) {
    return { status: 'error', message: 'not found' }
  }
  return {
    status: 'ok',
    [entityName]: row,
  }
}

module.exports = {
  applyFilters,
  applyPagination,
  applyFields,
  buildListQuery,
  formatListResponse,
  formatSingleResponse,
}
