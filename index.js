'use strict'

/**
 * @typedef {Object} callHTTPResponse
 * @property {Number} statusCode output statusCode
 * @property {*} body output body
 * @property {*} headers output headers
 * @property {Object} request
 * @property {Object} request.uri
 * @property {Number} request.port
 * @property {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} request.method input method
 * @property {Object} request.headers input headers
 */

const request = require('request-promise')
const http = require('http')
const { logger: defaultLogger, getSessionData } = require('dnorio-logger')(module)
const REGEX_SUCESS_STATUS_CODES = /^2/
const defaultOptions = {
  simple: false,
  resolveWithFullResponse: true,
  json: true,
  adicionalOptions: {},
  logger: defaultLogger
}

const createClient = ({
  simple = false,
  resolveWithFullResponse = true,
  json = true,
  adicionalOptions = {},
  logger = defaultLogger
} = defaultOptions) => {
  const client = request.defaults({ simple, resolveWithFullResponse, ...adicionalOptions })

  return {
    client,
    /** Do a http call, logs results and returns the response promise
     * @param {Object} param
     * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} [param.method] HTTP Method.
     * @param {String} param.uri URL string with protocol (Starting with http:// or https://).
     * @param {Object} [param.headers] Request headers.
     * @param {Object} [param.body] Request body (json).
     * @param {Boolean} [param.disableBodyLog] Disable all body log (default: false).
     * @param {Boolean} [param.disableBodyLogInput] Disable body log of input (default: false).
     * @param {Boolean} [param.disableBodyLogOutput] Disable body log of output (default: false).
     * @returns {Promise<callHTTPResponse>} Object with response, whose request property represents parts of the input
     */
    callHTTP: async ({
      method = 'GET',
      uri,
      headers = {},
      body,
      disableBodyLog,
      disableBodyLogInput,
      disableBodyLogOutput
    }) => {
      const options = {
        method,
        uri,
        headers: { ...headers, 'X-Req-Id': getSessionData().id },
        body,
        json
      }

      try {
        const result = await client(options)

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
        const isInvalidResponse = !(REGEX_SUCESS_STATUS_CODES.test(String(result.statusCode)))

        if (options.body && (isInvalidResponse || (!disableBodyLog && !disableBodyLogInput))) {
          message.inputs.body = options.body
        }
        if (isInvalidResponse || (!disableBodyLog && !disableBodyLogOutput)) {
          message.outputs.body = result.body
        }

        if (isInvalidResponse) {
          logger.errorEvent('HTTP Request Status Error', message)
        } else {
          logger.infoEvent('HTTP Request Status OK', message)
        }
        return result
      } catch (err) {
        let cause
        if (err.cause) {
          cause = {
            name: err.cause.name,
            message: err.cause.message,
            errno: err.cause.errno,
            code: err.cause.code,
            syscall: err.cause.syscall,
            address: err.cause.address,
            port: err.cause.port
          }
        }
        logger.errorEvent(
          'HTTP Request Failed',
          {
            ...options,
            error: {
              name: err.name,
              message: err.message,
              options: err.options,
              response: err.response,
              cause,
              stack: err.stack
            }
          }
        )
        throw err
      }
    },

    /**
     * @description Do a HTTP GET, modify both req and res objects, and optionally receives a formatter function for the response.
     * @param {Object} config - Config object for request
     * @param {string} config.url url
     * @param {Object} config.req req object
     * @param {Object} config.res res object
     * @param {Function} config.formatter formatter
     * @returns {Promise} Promise with error or empty
     */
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
            logger.errorEvent('HTTP Request Status Error', message)
          } else {
            logger.infoEvent('HTTP Request Status OK', message)
          }

          formatter(originalResponse)
        })
          .on('error', (err) => {
            logger.errorEvent(
              'getHTTPWithFormatter ERROR',
              {
                message: err.message,
                code: err.code,
                stack: err.stack,
              }
            )
            reject(err)
          })
          .on('end', resolve)
        req.pipe(newReq)
      })
    }
  }
}

module.exports = createClient
