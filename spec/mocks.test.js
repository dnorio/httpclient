const request = (url, options) => {
  return new Promise((resolve, reject) => {
    if (url.includes(' ') || !url.startsWith('http')) {
      reject(new Error('RequestError: Invalid URI'))
    } else {
      if (url.includes('returns306')) {
        resolve({ statusCode: 306 })
      } else if (url.includes('returns500')) {
        resolve({ statusCode: 500 })
      } else {
        resolve({ statusCode: 200 })
      }
    }
  })
}
request.defaults = (defaultOptions) => {
  return request
}

module.exports = {
  request
}
