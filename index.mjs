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

import request from 'request'
import http from 'http'
import Logger from '@dnorio/logger'

const { logger: defaultLogger, getSessionData } = Logger(import.meta)

const HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES = Number(process.env.HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES || 3)
const REGEX_SUCESS_STATUS_CODES = /^2/
const defaultOptions = {
  json: true,
  adicionalOptions: {},
  logger: defaultLogger
}

/**
 * Remove chaves diretas de um objeto bem definido
 * @param {*} obj
 * @returns {*[]} keys
 */
const removeKeys = (obj, keys) => Object.entries(obj)
  .filter(kv => !keys.includes(kv[0]))
  .reduce((acc, kv) => {
    acc[kv[0]] = kv[1]
    return acc
  }, {})

const incrementInputLog = ({
  isInvalidResponse,
  disableBodyLog,
  disableBodyLogInput,
  inputFormsToHide,
  options,
  message
}) => {
  if (isInvalidResponse || (!disableBodyLog && !disableBodyLogInput)) {
    if (options.body) message.inputs.body = options.body
    if (options.formData) message.inputs.formData = options.formData
    if (options.form) message.inputs.form = (inputFormsToHide.length && removeKeys(options.form, inputFormsToHide)) || options.form
  }
}

const incrementOutputLog = ({
  isInvalidResponse,
  disableBodyLog,
  disableBodyLogOutput,
  message,
  result
}) => {
  if (isInvalidResponse || (!disableBodyLog && !disableBodyLogOutput)) {
    message.outputs.body = result.body
  }
}

const hiddenOptions = (options, inputFormsToHide = [], inputHeadersToHide = []) => {
  inputFormsToHide.forEach(form => { delete options.form[form] })
  inputHeadersToHide.forEach(header => { delete options.headers[header] })
  return options
}

const INVALID_STATUS_ERROR_MESSAGE = 'HTTP Request Status Error'

const getFileName = function () {
  const obj = {}
  Error.captureStackTrace(obj, getFileName)
  let stackLine = obj.stack.split('\n')[2]
  return stackLine ? ':' + stackLine.split('(').pop().split(')').shift().split('file://').pop() : ''
}

const createClient = ({
  json = true,
  adicionalOptions = {},
  logger = defaultLogger
} = defaultOptions) => {
  const client = request.defaults(adicionalOptions)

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
     * @param {String[]} [param.inputHeadersToHide] Disable log of specified headers (input).
     * @param {String[]} [param.inputFormsToHide] Disable log of specified forms (input).
     * @param {String[]} [param.outputHeadersToHide] Disable log of specified headers (output).
     * @param {Object} [param.qs] qs option for request library.
     * @param {Object|Buffer} [param.formData] formData option for request library (multipart/form-data).
     * @param {Object} [param.form] form option for request library (Content-type: application/x-www-form-urlencoded).
     * @param {Number} [param.timeout] timeout in ms for request (default value is 3min).
     * @param {Boolean} [param.rejectNotOkStatus] Flag for throwing errors when invalid status codes (not 2xy).
     * @returns {Promise<callHTTPResponse>} Object with response, whose request property represents parts of the input
     */
    callHTTP: async function callHTTP ({
      method = 'GET',
      uri,
      headers = {},
      body,
      disableBodyLog,
      disableBodyLogInput,
      disableBodyLogOutput,
      inputHeadersToHide = [],
      inputFormsToHide = [],
      outputHeadersToHide = [],
      qs,
      form,
      formData,
      timeout = 180000,
      rejectNotOkStatus = false,
      rejectNotOkStatusMapper,
      rejectRequestFailedMapper,
      retryCount = 0
    }) {
      const startTime = Date.now()
      const file = getFileName()
      const options = {
        method,
        uri,
        timeout,
        headers: { ...headers, 'X-Req-Id': headers['X-Req-Id'] || getSessionData().id },
        body,
        json,
        qs,
        form,
        formData
      }
      return new Promise((resolve, reject) => {
        client(options, (error, response, body) => {
          if (error) {
            logger.errorDB({
                event: 'HTTP Request Failed',
                file
              },
              {
                ...hiddenOptions(options, inputFormsToHide, inputHeadersToHide),
                error: {
                  name: error.name,
                  message: error.message,
                  stack: error.stack,
                  code: error.code,
                  connect: error.connect,
                  error
                },
                responseTime: Date.now() - startTime
              }
            )
            if (error.message.includes('EAI_AGAIN') && retryCount < HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES) {
              logger.warnEvent('HTTP Request retry EAI_AGAIN', { retryCount: retryCount + 1, method, uri, HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES })
              return callHTTP({
                method,
                uri,
                headers,
                body,
                disableBodyLog,
                disableBodyLogInput,
                disableBodyLogOutput,
                inputHeadersToHide,
                inputFormsToHide,
                outputHeadersToHide,
                qs,
                form,
                formData,
                timeout,
                rejectNotOkStatus,
                rejectNotOkStatusMapper,
                rejectRequestFailedMapper,
                retryCount: retryCount + 1
              }).then(resolve, reject)
            }
            return reject(rejectRequestFailedMapper
              ? rejectRequestFailedMapper({ err: error, options })
              : error
            )
          } else {
            const result = response

            const message = {
              inputs: {
                method: options.method,
                uri: options.uri,
                qs: options.qs,
                headers: (inputHeadersToHide.length && removeKeys(options.headers, inputHeadersToHide)) || options.headers
              },
              outputs: {
                statusCode: result.statusCode,
                headers: (outputHeadersToHide.length && removeKeys(result.headers, outputHeadersToHide)) || result.headers
              },
              responseTime: Date.now() - startTime
            }
            const isInvalidResponse = !(REGEX_SUCESS_STATUS_CODES.test(String(result.statusCode)))

            incrementInputLog({
              isInvalidResponse,
              disableBodyLog,
              disableBodyLogInput,
              inputFormsToHide,
              options,
              message
            })
            incrementOutputLog({
              isInvalidResponse,
              disableBodyLog,
              disableBodyLogOutput,
              message,
              result
            })

            if (isInvalidResponse) {
              logger.errorDB({
                event: INVALID_STATUS_ERROR_MESSAGE,
                file
              }, message)
              if (rejectNotOkStatus) {
                return reject(rejectNotOkStatusMapper
                  ? rejectNotOkStatusMapper({ options, body: result.body, statusCode: result.statusCode })
                  : Error(INVALID_STATUS_ERROR_MESSAGE)
                )
              }
            } else {
              logger.infoDB({
                event: 'HTTP Request Status OK',
                file
              }, message)
            }
            return resolve(result)
          }
        })
      })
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
    getHTTPWithFormatter: ({ url, req, res, headers = {}, formatter = (originalResponse) => originalResponse.pipe(res) }) => {
      return new Promise((resolve, reject) => {
        const newReq = http.request(url, { headers }, (originalResponse) => {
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
            logger.errorEvent(INVALID_STATUS_ERROR_MESSAGE, message)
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

export default createClient