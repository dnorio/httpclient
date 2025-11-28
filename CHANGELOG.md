# Changelog

## 3.5.0 - 28/11/2025

### Updated

- Updates logger version.

## 3.4.0 - 27/11/2025

### Updated

- Updates dependencies for CVE.

## 3.3.0 - 26/11/2025

### Updated

- Updates logger and removes uuid dependencies.

## 3.2.0 - 09/11/2025

### Updated

- Updates formData option to accept instance of FormData.

## 3.1.0 - 03/04/2024

### Updated

- Returns responseTime in millis with 3 decimal point.

## 3.0.0 - 12/08/2023 - 05/10/2023

### Updated

- Minimal nodejs support is v16.15.0 using flag --no-experimental-fetch and v18.0.0 without the flag;
- Prepares to use fetch api;
- Drops out request lib and try to support initially most of cases using fetch api;
- rejectNotOkStatus is now true by default;
- Default timeout now is 30s;
- Removes adicionalOptions property;
- Removes client return from constructor;
- Adds fetch at the constructor return (todo: proxied version to garantee logs);
- Removes interface httpWithFormatter;
- Uses process.hrtime() instead of Date.now() to compute responseTime with microsec precision.
- If client is instanciated with stream=true, so the resolved body is a ReadableStream;
- Default value of inputHeadersToHide now is ['authorization', 'Authorization', 'access_token'];
- Allows to retry other type of errors through the option retryErrorCodes (default value is ['EAI_AGAIN']). It is recommended to use the value ['EAI_AGAIN', 'UND_ERR_SOCKET'] for read-only calls.

### Intermediary versions

#### 3.0.0-beta.1 - 12/08/2023

- Initial implementation of v3 changes.

#### 3.0.0-beta.2 - 30/08/2023

- Fixes missing getFileName at ESM version.

#### 3.0.0-beta.3 - 30/08/2023

- Fixes content-type.

#### 3.0.0-beta.4 - 30/08/2023

- Fixes retry check logic for EAI_AGAIN errors

#### 3.0.0-beta.5 - 01/09/2023

- Improves file logging

#### 3.0.0-beta.6 - 02/09/2023

- Set X-Req-Id and Content-Type only when necessary

#### 3.0.0-beta.7 - 02/09/2023

- Fixes out headers returning, updates output definition from callHTTP

#### 3.0.0-beta.8 - 03/09/2023

- Prevents TypeError: Request with GET/HEAD method cannot have body Exception

#### 3.0.0-beta.9 - 04/09/2023

- Adds error handling improvements

#### 3.0.0-beta.10 - 05/09/2023

- Fixes retry of UND_ERR_SOCKET

#### 3.0.0-beta.11 - 14/09/2023

- Fixes use of query parameters

#### 3.0.0-beta.12 - 15/09/2023

- Fixes missing await for non-json calls

#### 3.0.0 - 05/10/2023

- Logs inner error from cause when available. Closes v3 release version.

## 2.11.0 - 11/04/2023

### Updated

- Always propagates req-id to logs and calls. Adds support to retryDnsError and retryDnsErrorMs parameters.

## 2.10.0 - 23/10/2022

### Updated

- Adds retry logic for EAI_AGAIN.

## 2.9.3 - 28/02/2022

### Fixed

- Fixes logger injection in the creation of new instance with ESM.

## 2.9.2 - 28/03/2021

### Updated

- Adds headers for getHTTPWithFormatter.

## 2.9.1 - 12/02/2021

### Updated

- Removes injection of logger in ESM version, allowing better tracking of original caller file.

## 2.9.0 - 11/02/2021

### Updated

- ESM improvements.
- Adds scope.

## 2.8.1 - 06/01/2021

### Updated

- Allows hiding formParams from log when http exceptions happens.

## 2.8.0 - 05/01/2021

### Updated

- Allows hiding formParams from logs.

## 2.7.7 - 02/08/2020

### Update

- Fixes rejection with string to class Error.

## 2.7.6 - 01/04/2020

### Update

- Adds rejectNotOkStatusMapper and rejectRequestFailedMapper.

## 2.7.5 - 05/03/2020

### Fix

- Adds return.

## 2.7.4 - 03/03/2020

### Updated

- Marks dnorio-logger as peerDependency (should be installed in the main project instead).

## 2.7.3 - 19/02/2020

### Updated

- Updates mock file.

## 2.7.2 - 03/01/2020

### Modified

- Adds option for form (Content-type: application/x-www-form-urlencoded) and rejectNotOkStatus.

## 2.7.1 - 22/11/2019

### Modified

- Allows propagation of req-id provided by the user.

## 2.7.0 - 01/11/2019

### Modified

- Adds responseTime to logs.

## 2.6.0 - 24/10/2019

### Modified

- Removes dependency of request-promise, using only request directly.

## 2.5.0 - 23/10/2019

### Modified

- Fixes support for options qs and formData.
- Adds options to not log some headers.

## 2.4.0 - 15/10/2019

### Modified

- Propagates req-id via header.

## 2.3.2 - 31/07/2019

### Modified

- Adds mock file.

## 2.3.1 - 19/07/2019

### Modified

- Updates connection error logs.

## 2.3.0 - 15/07/2019

### Modified

- Updates logger.

## 2.1.1 - 08/07/2019

### Modified

- Updates logger.

## 2.0.6 - 26/06/2019

### Modified

- Logs input on severe errors.

## 2.0.5 - 18/06/2019

### Modified

- Fix option defaults.

## 2.0.4 - 18/06/2019

### Modified

- Adds option to toogle json usage.

## 2.0.3 - 30/05/2019

### Modified

- Reduces logs, keeping prefix reduction before objects.

## 2.0.2 - 24/05/2019

### Modified

- Logs inputBody and outputBody always when httpStatus is error.

## 2.0.1 - 24/05/2019

### Modified

- Logs inputBody only if exists.

## 2.0.0 - 24/05/2019

### Modified

- Security updates: removes bluebird, updates logger, request, request-promise and testing libs. Adds jsdoc and defaults method to GET. Breaking: Renames callHttp to callHTTP.

## 1.1.0 - 01/10/2018

### Added

- Adds option to not log body.
- Adds getHTTPWithFormatter.

## 1.0.0 - 29/07/2018

### Added

- Adds initial version.
- Adds tests.
- Adds README and CHANGELOG files.
