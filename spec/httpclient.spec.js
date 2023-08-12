'use strict'

const { expect } = require('chai')
const { getResMock, getHttpClientModule } = require('./mock.spec')

const logger = { infoEvent: () => {}, errorEvent: () => {}, infoDB: () => {}, errorDB: () => {} }

describe('/services/httpClient', () => {
  describe('#callHTTP', () => {
    it('Should do GET Request without errors', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient(undefined, logger)
      client.callHTTP({ method: 'GET', uri: 'http://www.google.com', rejectNotOkStatus: false })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(200)
          done()
        })
        .catch((err) => done(err))
    }).timeout(4000)

    it('Should set client options and logger properly', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient({
        json: true
      }, logger)
      client.callHTTP({ method: 'GET', uri: 'http://www.google.com', rejectNotOkStatus: false })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(200)
          done()
        })
        .catch((err) => done(err))
    })

    it('Should get 404 status properly', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient()
      client.callHTTP({ method: 'GET', uri: 'http://httpstat.us/404', rejectNotOkStatus: false })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(404)
          done()
        }).catch((err) => done(err))
    })

    it('Should catch and throw error for invalid URL', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient()
      client.callHTTP({ method: 'POST', uri: 'invalidURL' })
        .then((resp) => {
          done('The promise must be rejected')
        }).catch((err) => {
          expect(err.message).to.contains('Invalid URL')
          done()
        })
    })
  })
})