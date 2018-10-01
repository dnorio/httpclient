const request = require('request-promise')
const http = require('http')
const bluebird = require('bluebird')

const REGEX_SUCESS_STATUS_CODES = /^2/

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
      body,
      disableBodyLog,
      disableBodyLogInput,
      disableBodyLogOutput
    }) => {
      return bluebird.coroutine(function * () {
        let options = defaultOptions
        options.method = method
        options.body = body
        options.headers = headers

        try {
          let result = yield client(uri, options)

          const message = {
            inputs: {
              method: options.method,
              uri: options.uri,
              headers: options.headers
            },
            outputs: {
              statusCode: result.statusCode,
              headers: result.headers
            }
          }
          if (!disableBodyLog && !disableBodyLogInput) {
            message.inputs.body = options.body
          }
          if (!disableBodyLog && !disableBodyLogOutput) {
            message.outputs.body = result.body
          }

          if (!(REGEX_SUCESS_STATUS_CODES.test(String(result.statusCode)))) {
            logger.error('HTTP Request Status Error:')
            logger.error(message)
          } else {
            logger.info('HTTP Request Status OK:')
            logger.info(message)
          }

          return result
        } catch (err) {
          logger.info('HTTP Request Failed:')
          logger.error(err)
          throw err
        }
      })()
    },
    getHTTPWithFormatter: ({ url, req, res, formatter = (originalResponse) => originalResponse.pipe(res) }) => {
      return new Promise((resolve, reject) => {
        const newReq = http.request(url, (originalResponse) => {
          const message = {
            inputs: {
              method: 'GET',
              uri: url
            },
            outputs: {
              statusCode: originalResponse.statusCode,
              headers: originalResponse.headers
            }
          }

          if (!(REGEX_SUCESS_STATUS_CODES.test(String(originalResponse.statusCode)))) {
            logger.error('HTTP Request Status Error:')
            logger.error(message)
          } else {
            logger.info('HTTP Request Status OK:')
            logger.info(message)
          }

          formatter(originalResponse)
        })
          .on('error', (err) => {
            logger.error('getHTTPWithFormatter ERROR:')
            logger.error(err)
            reject(err)
          })
          .on('end', resolve)
        req.pipe(newReq)
      })
    }
  }
}

module.exports = clientConstructor
