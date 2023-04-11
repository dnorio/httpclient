'use strict'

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

class ExtendableError extends Error {
  constructor (message) {
    super(message)
    this.name = this.constructor.name
    if (typeof Error.captureStackTrace === 'function') {
      Error.captureStackTrace(this, this.constructor)
    } else {
      this.stack = (new Error(message)).stack
    }
  }
}
class RequestError extends ExtendableError {}

const getNativeHttpObject = (httpNativeResponse = {
  statusCode: 200, body: 'Tudo ok nativo', error: false
}) => {
  const response = getResMock()
  response.statusCode = httpNativeResponse.statusCode
  response.body = httpNativeResponse.body
  return {
    onError: () => {},
    onEnd: () => {},
    url: undefined,
    callback: () => {},
    response,
    request: function (url, headers, callback) {
      this.url = url
      this.headers = headers
      this.callback = callback
      return this
    },
    on: function (eventStr, handler) {
      if (eventStr === 'error') {
        this.onError = handler
        return this
      } else if (eventStr === 'end') {
        this.onEnd = handler
        this.callback(this.response)
        if (httpNativeResponse.error) {
          this.onError(httpNativeResponse.error)
        } else {
          this.onEnd(this.response)
        }
      }
    }
  }
}

const getRequestObject = (requestResponse = {
  statusCode: 200, body: 'Tudo ok request', error: false
}) => {
  const responses = requestResponse instanceof Array
    ? requestResponse : [requestResponse]
  return {
    responses,
    defaults: function (clientOptions) {
      return (requestOptions, callback) => {
        if (requestOptions.uri === 'invalidURL') {
          const err = new RequestError('Invalid URI')
          return callback(err, null, null)
        }

        const requestResponse = responses.shift()
        const response = {
          body: requestResponse.body,
          statusCode: requestResponse.statusCode
        }

        if (requestOptions.uri === 'http://httpstat.us/404') {
          response.statusCode = 404
          response.body = '404 Not Found'
        }

        if (requestResponse.error) {
          return callback(requestResponse.error, null, null)
        }
        return callback(null, response, response.body)
      }
    }
  }
}

const getHttpClientModule = (httpNativeResponse = {
  statusCode: 200,
  body: 'Tudo ok nativo',
  error: false
}, requestResponse = {
  statusCode: 200,
  body: 'Tudo ok',
  error: false
}) => {
  return proxyquire('./index', {
    request: getRequestObject(requestResponse),
    http: getNativeHttpObject(httpNativeResponse),
    '@dnorio/logger': () => ({
      logger: {
        infoEvent: () => {},
        errorEvent: () => {},
        infoDB: () => {},
        errorDB: () => {}
      },
      getSessionData: () => ({}),
    })
  })
}

module.exports = {
  getResMock,
  getHttpClientModule
}