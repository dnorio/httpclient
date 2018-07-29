const {expect} = require('chai')
const sinon = require('sinon')
const rewire = require('rewire')

const requestMock = require('./mocks.test').request

let httpClientConstructor = rewire('../index')
httpClientConstructor.__set__('request', requestMock)

describe('httpClient', () => {
  it('Should give RequestError for invalid request', (done) => {
    let loggerSpy = {
      info: sinon.spy(),
      error: sinon.spy()
    }
    let httpClient = httpClientConstructor(undefined, loggerSpy)

    httpClient.callHttp({
      method: 'GET',
      uri: 'url invalid'
    }).then((res) => {
      done('Should receive an error correctly')
    }).catch((err) => {
      expect(err.toString()).to.contains('RequestError')
      expect(loggerSpy.error.calledOnce).to.be.equal(true)
      done()
    })
  })

  it('Should handle valid http responses', (done) => {
    httpClientConstructor().callHttp({
      method: 'GET',
      uri: `http://someurlthatreturnsok.com/`
    }).then(() => {
      done()
    }).catch((err) => done(err))
  })

  it('Should handle info and redirection http responses', (done) => {
    httpClientConstructor().callHttp({
      method: 'GET',
      uri: `http://someurlthatreturns306.com/`
    }).then(() => {
      done()
    }).catch((err) => done(err))
  })

  it('Should handle error http responses', (done) => {
    httpClientConstructor().callHttp({
      method: 'GET',
      uri: `http://someurlthatreturns500.com/`
    }).then(() => {
      done()
    }).catch((err) => done(err))
  })
})
