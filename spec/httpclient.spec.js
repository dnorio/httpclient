'use strict'

const { expect } = require('chai')
const { getResMock, getHttpClientModule } = require('./mocks.spec')

describe('/services/httpClient', () => {
  describe('#callHTTP', () => {
    it('Should do GET Request without errors', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient(undefined, require('dnorio-logger')(module).logger)
      client.callHTTP({ method: 'GET', uri: 'http://www.google.com' })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(200)
          done()
        })
        .catch((err) => done(err))
    }).timeout(4000)

    it('Should set client options and logger properly', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient({
        simple: true,
        resolveWithFullResponse: false
      }, require('dnorio-logger')(module).logger)
      client.callHTTP({ method: 'GET', uri: 'http://www.google.com' })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(undefined)
          done()
        })
        .catch((err) => done(err))
    })

    it('Should get 404 status properly', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient()
      client.callHTTP({ method: 'GET', uri: 'http://httpstat.us/404' })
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
          expect(err.name).to.be.equal('RequestError')
          done()
        })
    })
  })

  describe('#getHTTPWithFormatter', () => {
    it('Should do GET Request without errors', (done) => {
      const httpClient = getHttpClientModule()
      const client = httpClient(undefined, require('dnorio-logger')(module).logger)
      let req = {}
      let res = getResMock()
      let formatter = () => {}
      let url = 'qualquer'
      client.getHTTPWithFormatter({ url, req, res, formatter })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(200)
          done()
        })
        .catch((err) => done(err))
    })

    it('Should do GET Request and log properly when status is not 2xx', (done) => {
      const httpClient = getHttpClientModule({ statusCode: 404, body: 'Not found mock' })
      const client = httpClient(undefined, require('dnorio-logger')(module).logger)
      let req = {}
      let res = getResMock()
      let url = 'qualquer'
      client.getHTTPWithFormatter({ url, req, res })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(404)
          done()
        })
        .catch((err) => done(err))
    })

    it('Should get error from http.request', (done) => {
      const httpClient = getHttpClientModule({ statusCode: 404, body: 'Not found mock', error: new Error('Something went wrong with http.request') })
      const client = httpClient(undefined, require('dnorio-logger')(module).logger)
      let req = {}
      let res = getResMock()
      let url = 'qualquer'
      client.getHTTPWithFormatter({ url, req, res })
        .then((resp) => {
          expect(resp.statusCode).to.be.equal(404)
          done('Should get error')
        })
        .catch(() => done())
    })
  })
})