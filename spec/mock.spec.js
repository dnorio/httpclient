const proxyquire = require('proxyquire').noCallThru()

const getResMock = () => {
  return {
    body: {},
    statusCode: 200,
    headers: {
    },
    status: function (statusCode) {
      this.statusCode = statusCode
      return this
    },
    sendStatus: function (statusCode) {
      this.statusCode = statusCode
      return this
    },
    send: function (body) {
      this.body = body
      return this
    },
    json: function (body) {
      this.body = body
      return this
    },
    end: function () {
      return this
    },
    set: function (headerName, value) {
      this.headers[headerName] = value
      return this
    },
    get: function (any) {
      return this.headers[any]
    },
    pipe: function (any) {
      Object.assign(this.headers, any.headers)
      Object.assign(this.body, any.body)
      Object.assign(this.statusCode, any.statusCode)
      return this
    },
    writeHead: function (statusCode, any) {
      Object.assign(this.headers, any)
      this.statusCode = statusCode
      return this
    },
    header: function () {
      return this
    }
  }
}

const createFetchMock = (fetchResponse = { statusCode: 200, body: 'Tudo ok fetch', error: false }) => {
  const responses = fetchResponse instanceof Array ? fetchResponse : [fetchResponse]

  return async (uri, options) => {
    const responseInput = responses.length > 1 ? responses.shift() : responses[0]

    let status = responseInput.statusCode
    let body = responseInput.body

    if (uri === 'http://httpstat.us/404') {
      status = 404
      body = '404 Not Found'
    }

    if (responseInput.error) {
      throw responseInput.error
    }

    return {
      status,
      ok: status >= 200 && status < 300,
      headers: new Map([['content-type', 'application/json']]),
      text: async () => typeof body === 'string' ? body : JSON.stringify(body),
      json: async () => typeof body === 'string' ? JSON.parse(body) : body,
      body
    }
  }
}

const getHttpClientModule = (fetchResponse = {
  statusCode: 200,
  body: 'Tudo ok fetch',
  error: false
}) => {
  const mockFetch = createFetchMock(fetchResponse)

  const httpClientModule = proxyquire('../index', {
    '@dnorio/logger': () => ({
      logger: {
        infoEvent: () => {},
        warnEvent: () => {},
        errorEvent: () => {},
        infoDB: () => {},
        warnDB: () => {},
        errorDB: () => {}
      },
      getSessionData: () => ({})
    })
  })

  return (options, logger) => {
    const client = httpClientModule(options, logger)
    client.fetch = mockFetch
    return client
  }
}

module.exports = {
  getResMock,
  getHttpClientModule,
  createFetchMock
}