const {
  createFetchMock,
  getResMock
} = require('./spec/mock.spec')

const getHttpClientModule = (fetchResponse = {
  statusCode: 200,
  body: 'Tudo ok fetch',
  error: false
}) => {
  const mockFetch = createFetchMock(fetchResponse)

  const httpClientModule = proxyquire('@dnorio/httpclient', {
    '@dnorio/logger': () => ({
      logger: {
        infoEvent: () => {},
        warnEvent: () => {},
        errorEvent: () => {},
        infoDB: () => {},
        warnDB: () => {},
        errorDB: () => {}
      },
      getSessionData: () => ({})
    })
  })

  return (options, logger) => {
    const client = httpClientModule(options, logger)
    client.fetch = mockFetch
    return client
  }
}

module.exports = {
  getResMock,
  getHttpClientModule
}