/**
 * @typedef {{ headers: Object.<string, string>, body: ReadableStream<Uint8Array> | string | Object.<string, any> | Array | null, statusCode: number, responseTime: number }} callHTTPResponse
 */

import { URL, URLSearchParams } from 'url'

import { randomUUID as uuidv4 } from 'node:crypto'
import Logger from '@dnorio/logger'

const { logger: defaultLogger, getSessionData } = Logger(import.meta)

const HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES = Number(process.env.HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES || 3)
const defaultRetryDnsError = process.env.HTTP_CLIENT_EAI_AGAIN_RETRY === 'true'
const defaultRetryDnsErrorMs = Number(process.env.HTTP_CLIENT_EAI_AGAIN_RETRY_MS || 1000)
const defaultOptions = {
  json: true,
  stream: false,
  logger: defaultLogger
}

/**
 * @param {number} ms
 */
const sleepMS = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })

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

/**
 * @param {Response} response
 */
const tryParse = async (response) => {
  let initialResult
  try {
    initialResult = await response.text()
    return JSON.parse(initialResult)
  } catch {
    return initialResult
  }
}

const getFileName = function () {
  const obj = {}
  Error.captureStackTrace(obj, getFileName)
  let stackLine = obj.stack.split('\n')[2]
  return stackLine ? stackLine.split('(').pop().split(')').shift().split('file://').pop() : ''
}

/**
 * Computes elapsedTime string
 * @param {[number, number]} hrTimeEnd
 * @param {[number, number]} hrTimeStart
 */
const computeResponseTimeStrFromHrTimes = (hrTimeEnd, hrTimeStart) =>
  Number(((hrTimeEnd[0] - hrTimeStart[0]) * 1e3 + (hrTimeEnd[1] - hrTimeStart[1]) * 1e-6).toFixed(3))

const createClient = ({
  json = true,
  stream = false,
  logger = defaultLogger
} = defaultOptions) => {
  const httpClientFetch = fetch
  return {
    fetch: httpClientFetch,
    /** Do a http call, logs results and returns the response promise
     * @param {Object} param
     * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} [param.method] HTTP Method.
     * @param {string} param.uri URL string with protocol (Starting with http:// or https://).
     * @param {Object.<string, string>} [param.headers] Request headers.
     * @param {Object.<string, any>} [param.body] Request body (json).
     * @param {boolean} [param.disableBodyLog] Disable all body log (default: false).
     * @param {boolean} [param.disableBodyLogInput] Disable body log of input (default: false).
     * @param {boolean} [param.disableBodyLogOutput] Disable body log of output (default: false).
     * @param {string[]} [param.inputHeadersToHide] Disable log of specified headers (input).
     * @param {string[]} [param.inputFormsToHide] Disable log of specified forms (input).
     * @param {string[]} [param.outputHeadersToHide] Disable log of specified headers (output).
     * @param {Object.<string, string>} [param.qs] qs option.
     * @param {Object.<string, string>|Buffer|FormData} [param.formData] formData option for request library (multipart/form-data).
     * @param {Object} [param.form] form option for request library (Content-type: application/x-www-form-urlencoded).
     * @param {number} [param.timeout] timeout in ms for request (default value is 3min).
     * @param {boolean} [param.rejectNotOkStatus] Flag for throwing errors when invalid status codes (not 2xy).
     * @param {boolean} [param.retryDnsError] Flag for retrying request when occurs dns errors. Default is false or value of HTTP_CLIENT_EAI_AGAIN_RETRY env.
     * @param {number} [param.retryDnsErrorMs] Time in ms between retries when dns error occurs. Default is 1000 or value of HTTP_CLIENT_EAI_AGAIN_RETRY_MS env.
     * @param {string[]} [param.retryErrorCodes] Array of errorCodes to be retried safely. Defaults to ['EAI_AGAIN'].
     * @param {number} [param.retryCount] Counter of retries done when errors occurs. Default is 0 to count until reaches value of HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES env (which defaults to 3).
     * @returns {Promise<callHTTPResponse>}
     */
    callHTTP: async function callHTTP ({
      method = 'GET',
      uri,
      headers = {},
      body,
      disableBodyLog,
      disableBodyLogInput,
      disableBodyLogOutput,
      inputHeadersToHide = ['authorization', 'Authorization', 'access_token'],
      inputFormsToHide = [],
      outputHeadersToHide = [],
      qs,
      form,
      formData,
      timeout = 30000,
      rejectNotOkStatus = true,
      rejectNotOkStatusMapper,
      rejectRequestFailedMapper,
      retryDnsError = defaultRetryDnsError,
      retryDnsErrorMs = defaultRetryDnsErrorMs,
      retryErrorCodes = ['EAI_AGAIN'],
      retryCount = 0
    }) {
      const hrTimeStart = process.hrtime()
      const inputHeaders = { ...headers }
      let reqId = inputHeaders['x-req-id'] || inputHeaders['X-Req-Id']
      if (!reqId) {
        reqId = getSessionData().id || uuidv4()
        inputHeaders['X-Req-Id'] = reqId
      }
      const file = getFileName()
      const options = {
        method,
        uri,
        timeout,
        headers: inputHeaders,
        body,
        json,
        qs,
        form,
        formData
      }
      if (options.body && (method === 'GET' || method === 'HEAD')) {
        delete options.body
        delete options.headers['content-length']
        delete options.headers['Content-Length']
      }
      let returnResult = null
      let returnError = null
      let timeoutId = null
      try {
        const url = new URL(uri)
        if (qs && Object.keys(qs).length) {
          url.search = new URLSearchParams(qs).toString()
        }
        let inputBody = options.body
        const hasContentTypeHeader = options.headers['content-type'] || options.headers['Content-Type']
        let contentTypeHeader
        if (formData) {
          inputBody = formData instanceof FormData
            ? formData
            : Object.entries(formData).reduce((fd, [key, value]) => {
                if (value !== undefined) fd.set(key, value)
                return fd
              }, new FormData())
        } else if (form) {
          inputBody = new URLSearchParams(form)
          contentTypeHeader = 'application/x-www-form-urlencoded;charset=UTF-8'
        } else if (json) {
          inputBody = JSON.stringify(options.body)
          contentTypeHeader = 'application/json'
        }
        if (!hasContentTypeHeader && contentTypeHeader) {
          options.headers['Content-Type'] = contentTypeHeader
        }
        const controller = new AbortController()
        timeoutId = setTimeout(() => controller.abort(), timeout)
        const rawResult = await httpClientFetch(url.href, {
          method,
          headers: options.headers,
          body: inputBody,
          signal: controller.signal
        })
        let resultBody = rawResult.body
        if (!stream) {
          resultBody = json ? (await tryParse(rawResult)) : (await rawResult.text())
        }
        clearTimeout(timeoutId)
        const result = {
          headers: Object.fromEntries(rawResult.headers.entries()),
          body: resultBody,
          statusCode: rawResult.status
        }
        const hrTimeEnd = process.hrtime()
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
          }
        }
        const responseTime = computeResponseTimeStrFromHrTimes(hrTimeEnd, hrTimeStart)
        message.responseTime = `${responseTime}ms`
        result.responseTime = responseTime

        const isInvalidResponse = !(String(result.statusCode).startsWith('2'))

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
            file,
            'req-id': reqId
          }, message)
          if (rejectNotOkStatus) {
            returnError = rejectNotOkStatusMapper
              ? rejectNotOkStatusMapper({ options, body: result.body, statusCode: result.statusCode })
              : Error(INVALID_STATUS_ERROR_MESSAGE)
          }
        } else {
          logger.infoDB({
            event: 'HTTP Request Status OK',
            file,
            'req-id': reqId
          }, message)
        }
        returnResult = result
      } catch (error) {
        if (timeoutId) {
          clearTimeout(timeoutId)
        }
        const hrTimeEnd = process.hrtime()
        const errorCode = error.cause?.code
        if (retryErrorCodes.includes(errorCode) && retryDnsError && retryCount < HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES) {
          logger.warnDB({
            event: `HTTP Request retry ${errorCode}`,
            file,
            'req-id': reqId
          }, {
            uri,
            retryCount: retryCount + 1,
            HTTP_CLIENT_EAI_AGAIN_MAX_RETRIES,
            responseTime: `${computeResponseTimeStrFromHrTimes(hrTimeEnd, hrTimeStart)}ms`
          })
          await sleepMS(retryDnsErrorMs)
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
            retryDnsError,
            retryDnsErrorMs,
            retryErrorCodes,
            retryCount: retryCount + 1
          })
        }
        let customError = error
        let customErrorForLog = {
          message: error.message,
          cause: error.cause instanceof Error
            ? { name: error.cause.name, message: error.cause.message, stack: error.cause.stack }
            : error.cause,
          name: error.name,
          stack: error.stack
        }
        if (error.name === 'AbortError') {
          customError = Error('Request Timeout')
          customErrorForLog = {
            message: customError.message,
            stack: customError.stack
          }
        }
        logger.errorDB(
          {
            event: 'HTTP Request Failed',
            file,
            'req-id': reqId
          },
          {
            ...hiddenOptions(options, inputFormsToHide, inputHeadersToHide),
            error: customErrorForLog,
            retryCount,
            responseTime: `${computeResponseTimeStrFromHrTimes(hrTimeEnd, hrTimeStart)}ms`,
            timeout: `${timeout}ms`
          }
        )
        returnError = rejectRequestFailedMapper
          ? rejectRequestFailedMapper({ err: customError, options })
          : customError
      }
      if (returnError) {
        throw returnError
      }
      return returnResult
    }
  }
}

export default createClient