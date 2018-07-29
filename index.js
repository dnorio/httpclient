const request = require('request-promise')
const bluebird = require('bluebird')

const rgxValidStatusCodes = /^2/
const rgxInfoOrRedirectionStatusCodes = /^1|^3/

let _logger = require('dnorio-logger')(module).logger

const defaultOptions = {
  resolveWithFullResponse: true,
  simple: false,
  json: true
}

const clientConstructor = (options = defaultOptions, logger = _logger) => {
  const client = request.defaults(options)

  return {
    client,
    callHttp: ({
      method,
      uri,
      headers,
      body
    }) => {
      return bluebird.coroutine(function * () {
        let options = defaultOptions
        options.method = method
        options.body = body
        options.headers = headers

        try {
          let result = yield client(uri, options)
          if (rgxValidStatusCodes.test('' + result.statusCode)) {
            logger.info(`HTTP Request\n{\n\tmethod:${method},\n\turl:${uri},\n\tstatusCode: \x1b[32m${result.statusCode}\x1b[0m\n}`)
          } else if (rgxInfoOrRedirectionStatusCodes.test('' + result.statusCode)) {
            logger.info(`HTTP Request\n{\n\tmethod:${method},\n\turl:${uri},\n\tstatusCode: \x1b[33m${result.statusCode}\x1b[0m\n}`)
          } else {
            logger.error(`HTTP Error\n{\n\tmethod:${method},\n\turl:${uri},\n\tstatusCode: \x1b[31m${result.statusCode}\x1b[0m\n}`)
          }
          return result
        } catch (err) {
          logger.error(JSON.stringify({
            method: options.method,
            url: uri,
            error: {
              name: err.name,
              message: err.message
            }
          }, undefined, 2))
          throw err
        }
      })()
    }
  }
}

module.exports = clientConstructor
