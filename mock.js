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
    request: function (url, callback) {
      this.url = url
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

const getRequestPromiseObject = (requestPromiseResponse = {
  statusCode: 200, body: 'Tudo ok requestPromise', error: false
}) => {
  const responses = requestPromiseResponse instanceof Array
    ? requestPromiseResponse : [requestPromiseResponse]
  return {
    responses,
    defaults: function (clientOptions) {
      const resolveWithFullResponse = clientOptions.resolveWithFullResponse
      return async (requestOptions) => {
        if (requestOptions.uri === 'invalidURL') {
          throw new RequestError('Request Error Mock')
        }

        const requestPromiseResponse = responses.shift()
        const response = {
          body: requestPromiseResponse.body,
        }

        if (resolveWithFullResponse) {
          if (requestOptions.uri === 'http://httpstat.us/404') {
            response.statusCode = 404
            response.body = '404 Not Found'
          } else {
            response.statusCode = requestPromiseResponse.statusCode
          }
        }

        if (!requestPromiseResponse.error) return Promise.resolve(response)
        else return Promise.reject(requestPromiseResponse.error)
      }
    }
  }
}

const getHttpClientModule = (requestPromiseResponse = {
  statusCode: 200,
  body: 'Tudo ok requestPromise',
  error: false
}, httpNativeResponse = {
  statusCode: 200,
  body: 'Tudo ok nativo',
  error: false
}) => {
  return proxyquire('dnorio-httpclient', {
    'request-promise': getRequestPromiseObject(requestPromiseResponse),
    http: getNativeHttpObject(httpNativeResponse)
  })
}

module.exports = {
  getResMock,
  getHttpClientModule
}