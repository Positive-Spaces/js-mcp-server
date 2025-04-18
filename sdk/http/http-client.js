/**
 * HTTP utility functions for the JavaScript MCP SDK
 * Provides convenient wrappers for making HTTP requests within WASI components
 */

// Import the outgoing handler from WASI HTTP
import { handle as httpHandle } from "wasi:http/outgoing-handler@0.2.0";
import { OutgoingRequest, Fields } from "wasi:http/types@0.2.0";

/**
 * Parse a URL into components needed for the request
 * @param {string} url - The URL to parse
 * @returns {object} - Object containing scheme, pathAndQuery, authority
 */
function parseUrl(url) {
  try {
    const parsedUrl = new URL(url);
    const scheme = parsedUrl.protocol.replace(':', '').toUpperCase();
    const authority = parsedUrl.host;
    const pathAndQuery = parsedUrl.pathname + (parsedUrl.search || '');
    
    return { scheme, authority, pathAndQuery };
  } catch (error) {
    console.error(`Error parsing URL ${url}:`, error);
    throw new Error(`Invalid URL: ${error.message}`);
  }
}

/**
 * Create a scheme object for the HTTP request
 * @param {string} scheme - The scheme (e.g., 'http', 'https')
 * @returns {object} - Scheme object with tag property
 */
function createScheme(scheme) {
  const upperScheme = scheme.toUpperCase();
  
  if (upperScheme === 'HTTP') {
    return { tag: 'HTTP' };
  } else if (upperScheme === 'HTTPS') {
    return { tag: 'HTTPS' };
  } else {
    return { tag: 'OTHER', val: scheme };
  }
}

/**
 * Create a method object for the HTTP request
 * @param {string} method - The HTTP method (e.g., 'GET', 'POST')
 * @returns {object} - Method object with tag property
 */
function createMethod(method) {
  const upperMethod = method.toUpperCase();
  
  switch (upperMethod) {
    case 'GET': return { tag: 'get' };
    case 'POST': return { tag: 'post' };
    case 'PUT': return { tag: 'put' };
    case 'DELETE': return { tag: 'delete' };
    case 'PATCH': return { tag: 'patch' };
    case 'HEAD': return { tag: 'head' };
    case 'OPTIONS': return { tag: 'options' };
    default: return { tag: 'other', val: method };
  }
}

/**
 * Make an HTTP request
 * @param {string} url - The URL to request
 * @param {string} method - The HTTP method to use
 * @param {object} options - Additional options for the request
 * @param {object|string} [options.body] - Request body (object will be JSONified)
 * @param {object} [options.headers] - Request headers
 * @param {boolean} [options.json=false] - Whether to parse the response as JSON
 * @param {boolean} [options.rawResponse=false] - Whether to return the raw response object
 * @returns {Promise<object|string>} - Response data
 */
async function request(url, method, options = {}) {
  console.log("[HTTP Client] Starting request:", { url, method });
  
  const { body, headers = {}, json = false, rawResponse = false } = options;
  
  // Parse URL components
  const { scheme, authority, pathAndQuery } = parseUrl(url);
  console.log("[HTTP Client] Parsed URL components:", { scheme, authority, pathAndQuery });
  
  // Create method and scheme objects
  const httpMethod = createMethod(method);
  const httpScheme = createScheme(scheme);
  console.log("[HTTP Client] Created method and scheme:", { httpMethod, httpScheme });
  
  // Create headers fields
  const headerFields = new Fields();
  
  // Add content-type if JSON
  if (json && body) {
    headerFields.set('Content-Type', [new TextEncoder().encode('application/json')]);
  }
  
  // Add other headers
  Object.entries(headers).forEach(([key, value]) => {
    headerFields.set(key, [new TextEncoder().encode(String(value))]);
  });
  
  console.log("[HTTP Client] Creating request with:", {
    method: httpMethod,
    pathAndQuery: pathAndQuery,
    scheme: httpScheme,
    authority: authority
  });
  
  // Create the request using the constructor approach from the example
  const req = new OutgoingRequest(headerFields);
  
  // Set the required properties
  req.setMethod(httpMethod);
  req.setPathWithQuery(pathAndQuery);
  req.setScheme(httpScheme);
  req.setAuthority(authority);
  
  console.log("[HTTP Client] Created request object");
  
  // Add body if present
  if (body) {
    console.log("[HTTP Client] Adding request body");
    const reqBody = req.body();
    
    if (json && typeof body === 'object') {
      const jsonString = JSON.stringify(body);
      console.log("[HTTP Client] JSON body:", jsonString);
      const encoder = new TextEncoder();
      const uint8Array = encoder.encode(jsonString);
      reqBody.write(uint8Array);
    } else if (typeof body === 'string') {
      console.log("[HTTP Client] String body length:", body.length);
      const encoder = new TextEncoder();
      const uint8Array = encoder.encode(body);
      reqBody.write(uint8Array);
    } else {
      throw new Error('Body must be a string or an object for JSON requests');
    }
    
    // Finish the body
    reqBody.flush();
    console.log("[HTTP Client] Body flushed");
    
    reqBody.finish();
    console.log("[HTTP Client] Body finished");
  }
  
  // Send request
  console.log("[HTTP Client] About to call httpHandle");
  const futureResponse = httpHandle(req, null);
  console.log("[HTTP Client] httpHandle response type:", typeof futureResponse);
  
  if (!futureResponse) {
    console.error("[HTTP Client] httpHandle returned undefined");
    throw new Error('HTTP handle returned undefined');
  }
  
  if (futureResponse.err) {
    console.error("[HTTP Client] HTTP request failed with error:", futureResponse.err);
    throw new Error(`HTTP request failed: ${JSON.stringify(futureResponse.err)}`);
  }
  
  console.log("[HTTP Client] Got future response");
  
  // Handle both unwrapped and wrapped responses
  let response;
  if (typeof futureResponse.subscribe === 'function') {
    // If futureResponse itself has subscribe method, jco has unwrapped it
    console.log("[HTTP Client] Using unwrapped response directly");
    response = futureResponse;
  } else if (futureResponse.ok && typeof futureResponse.ok.subscribe === 'function') {
    // If response is wrapped in a Result
    console.log("[HTTP Client] Using wrapped response: futureResponse.ok");
    response = futureResponse.ok;
  } else {
    console.error("[HTTP Client] Unexpected response format:", futureResponse);
    throw new Error('Unexpected response format from HTTP handle');
  }
  
  if (!response) {
    console.error("[HTTP Client] Response is undefined or invalid");
    throw new Error('Response is undefined or invalid');
  }
  
  console.log("[HTTP Client] About to subscribe to response");
  const pollable = response.subscribe();
  
  console.log("[HTTP Client] About to block on pollable");
  await pollable.block();
  console.log("[HTTP Client] Block completed");
  
  console.log("[HTTP Client] About to get response result");
  const responseResult = response.get();
  console.log("[HTTP Client] Response result received, type:", typeof responseResult);
  
  if (!responseResult) {
    console.error("[HTTP Client] No response received");
    throw new Error('No response received');
  }
  
  // Handle both unwrapped and wrapped response results
  let httpResponse;
  if (responseResult.status && typeof responseResult.status === 'function') {
    // Direct response object (unwrapped)
    console.log("[HTTP Client] Using direct response object");
    httpResponse = responseResult;
  } else if (responseResult.err) {
    // Result with error
    console.error("[HTTP Client] HTTP request error:", responseResult.err);
    throw new Error(`HTTP request error: ${JSON.stringify(responseResult.err)}`);
  } else if (responseResult.tag === 'ok' && responseResult.val) {
    if (responseResult.val.tag === 'ok' && responseResult.val.val) {
      // Nested Result with tag/val format
      console.log("[HTTP Client] Using nested response with tag/val format");
      httpResponse = responseResult.val.val;
    } else if (responseResult.val.err) {
      // Error in inner result
      console.error("[HTTP Client] Inner result error:", responseResult.val.err);
      throw new Error(`Inner result error: ${JSON.stringify(responseResult.val.err)}`);
    } else {
      // Direct value in first ok
      console.log("[HTTP Client] Using direct val from first ok");
      httpResponse = responseResult.val;
    }
  } else if (responseResult.ok && responseResult.ok.err) {
    // Nested Result with error
    console.error("[HTTP Client] HTTP response error:", responseResult.ok.err);
    throw new Error(`HTTP response error: ${JSON.stringify(responseResult.ok.err)}`);
  } else if (responseResult.ok && responseResult.ok.ok && responseResult.ok.ok.status) {
    // Nested Result with success
    console.log("[HTTP Client] Using nested response: responseResult.ok.ok");
    httpResponse = responseResult.ok.ok;
  } else {
    // Unknown response format
    console.error("[HTTP Client] Unexpected response result format:", responseResult);
    throw new Error('Unexpected response result format');
  }
  
  console.log("[HTTP Client] Processing HTTP response");
  const status = httpResponse.status();
  console.log("[HTTP Client] Response status:", status);
  
  if (status >= 400) {
    throw new Error(`HTTP request failed with status code ${status}`);
  }
  
  // Get response body
  console.log("[HTTP Client] Getting response body");
  const responseBody = httpResponse.consume();
  
  if (!responseBody) {
    console.error("[HTTP Client] Failed to consume response body");
    throw new Error("Failed to consume response body");
  }
  
  console.log("[HTTP Client] Response body type:", typeof responseBody);
  console.log("[HTTP Client] Response body structure:", responseBody);
  
  // Get the stream, handling potential wrapping
  let stream;
  if (typeof responseBody.stream === 'function') {
    // Direct access to stream function
    console.log("[HTTP Client] Getting stream from responseBody.stream()");
    stream = responseBody.stream();
  } else if (responseBody.ok && typeof responseBody.ok.stream === 'function') {
    // Wrapped in Result with ok property
    console.log("[HTTP Client] Getting stream from responseBody.ok.stream()");
    stream = responseBody.ok.stream();
  } else if (responseBody.tag === 'ok' && responseBody.val && typeof responseBody.val.stream === 'function') {
    // Wrapped in Result with tag/val format
    console.log("[HTTP Client] Getting stream from responseBody.val.stream()");
    stream = responseBody.val.stream();
  } else if (responseBody.tag === 'ok' && responseBody.val && responseBody.val.tag === 'ok' && 
             responseBody.val.val && typeof responseBody.val.val.stream === 'function') {
    // Double-wrapped in Result with tag/val format
    console.log("[HTTP Client] Getting stream from responseBody.val.val.stream()");
    stream = responseBody.val.val.stream();
  } else {
    console.error("[HTTP Client] No valid stream method found on response body:", responseBody);
    throw new Error("No valid stream method found on response body");
  }
  
  if (!stream) {
    console.error("[HTTP Client] Failed to get response stream");
    throw new Error("Failed to get response stream");
  }
  
  // Read all data from the stream
  console.log("[HTTP Client] Reading response data");
  let data = new Uint8Array(0);
  
  try {
    while (true) {
      const chunk = await stream.read(1024);
      console.log("[HTTP Client] Read chunk of size:", chunk.length);
      
      if (chunk.length === 0) {
        console.log("[HTTP Client] End of stream reached");
        break;
      }
      
      const newData = new Uint8Array(data.length + chunk.length);
      newData.set(data);
      newData.set(chunk, data.length);
      data = newData;
    }
  } catch (error) {
    console.error("[HTTP Client] Error reading from stream:", error);
    throw new Error(`Error reading from stream: ${error.message}`);
  }
  
  // Convert the binary data to text
  const text = new TextDecoder().decode(data);
  console.log("[HTTP Client] Response data length:", text.length);
  
  if (rawResponse) {
    return {
      status,
      data,
      text: () => text,
      json: () => JSON.parse(text)
    };
  }
  
  if (json) {
    try {
      console.log("[HTTP Client] Parsing JSON response");
      return JSON.parse(text);
    } catch (error) {
      console.error("[HTTP Client] Error parsing JSON:", error);
      throw new Error(`Failed to parse JSON response: ${error.message}`);
    }
  }
  
  return text;
}

/**
 * Make a GET request
 * @param {string} url - The URL to request
 * @param {object} options - Additional options for the request
 * @returns {Promise<object|string>} - Response data
 */
async function get(url, options = {}) {
  return request(url, 'GET', options);
}

/**
 * Make a POST request
 * @param {string} url - The URL to request
 * @param {object|string} body - Request body
 * @param {object} options - Additional options for the request
 * @returns {Promise<object|string>} - Response data
 */
async function post(url, body, options = {}) {
  return request(url, 'POST', { ...options, body });
}

/**
 * Make a PUT request
 * @param {string} url - The URL to request
 * @param {object|string} body - Request body
 * @param {object} options - Additional options for the request
 * @returns {Promise<object|string>} - Response data
 */
async function put(url, body, options = {}) {
  return request(url, 'PUT', { ...options, body });
}

/**
 * Make a DELETE request
 * @param {string} url - The URL to request
 * @param {object} options - Additional options for the request
 * @returns {Promise<object|string>} - Response data
 */
async function del(url, options = {}) {
  return request(url, 'DELETE', options);
}

/**
 * Make a PATCH request
 * @param {string} url - The URL to request
 * @param {object|string} body - Request body
 * @param {object} options - Additional options for the request
 * @returns {Promise<object|string>} - Response data
 */
async function patch(url, body, options = {}) {
  return request(url, 'PATCH', { ...options, body });
}

/**
 * Make a HEAD request
 * @param {string} url - The URL to request
 * @param {object} options - Additional options for the request
 * @returns {Promise<object>} - Response headers and status
 */
async function head(url, options = {}) {
  return request(url, 'HEAD', { ...options, rawResponse: true });
}

/**
 * Make an OPTIONS request
 * @param {string} url - The URL to request
 * @param {object} options - Additional options for the request
 * @returns {Promise<object>} - Response headers and status
 */
async function options(url, options = {}) {
  return request(url, 'OPTIONS', { ...options, rawResponse: true });
}

/**
 * Make a POST request with JSON data
 * @param {string} url - The URL to request
 * @param {object} data - JSON data to send
 * @param {object} options - Additional options for the request
 * @returns {Promise<object>} - Parsed JSON response
 */
async function postJson(url, data, options = {}) {
  return post(url, data, { ...options, json: true });
}

/**
 * Make a PUT request with JSON data
 * @param {string} url - The URL to request
 * @param {object} data - JSON data to send
 * @param {object} options - Additional options for the request
 * @returns {Promise<object>} - Parsed JSON response
 */
async function putJson(url, data, options = {}) {
  return put(url, data, { ...options, json: true });
}

/**
 * Make a PATCH request with JSON data
 * @param {string} url - The URL to request
 * @param {object} data - JSON data to send
 * @param {object} options - Additional options for the request
 * @returns {Promise<object>} - Parsed JSON response
 */
async function patchJson(url, data, options = {}) {
  return patch(url, data, { ...options, json: true });
}

/**
 * Make a POST request with form data
 * @param {string} url - The URL to request
 * @param {object} formData - Form data as key-value pairs
 * @param {object} options - Additional options for the request
 * @returns {Promise<string|object>} - Response data
 */
async function postForm(url, formData, options = {}) {
  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    ...options.headers
  };
  
  // Convert form data to URL encoded string
  const formBody = Object.entries(formData)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  
  return post(url, formBody, { ...options, headers });
}

/**
 * Make a PUT request with form data
 * @param {string} url - The URL to request
 * @param {object} formData - Form data as key-value pairs
 * @param {object} options - Additional options for the request
 * @returns {Promise<string|object>} - Response data
 */
async function putForm(url, formData, options = {}) {
  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    ...options.headers
  };
  
  // Convert form data to URL encoded string
  const formBody = Object.entries(formData)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
  
  return put(url, formBody, { ...options, headers });
}

/**
 * Create an HTTP client with default options
 * @param {object} defaultOptions - Default options for all requests
 * @returns {object} - HTTP client with request methods
 */
async function createHttpClient(defaultOptions = {}) {
  return {
    request: (url, method, options) => request(url, method, { ...defaultOptions, ...options }),
    get: (url, options) => get(url, { ...defaultOptions, ...options }),
    post: (url, body, options) => post(url, body, { ...defaultOptions, ...options }),
    put: (url, body, options) => put(url, body, { ...defaultOptions, ...options }),
    delete: (url, options) => del(url, { ...defaultOptions, ...options }),
    patch: (url, body, options) => patch(url, body, { ...defaultOptions, ...options }),
    head: (url, options) => head(url, { ...defaultOptions, ...options }),
    options: (url, options) => options(url, { ...defaultOptions, ...options }),
    postJson: (url, data, options) => postJson(url, data, { ...defaultOptions, ...options }),
    putJson: (url, data, options) => putJson(url, data, { ...defaultOptions, ...options }),
    patchJson: (url, data, options) => patchJson(url, data, { ...defaultOptions, ...options }),
    postForm: (url, formData, options) => postForm(url, formData, { ...defaultOptions, ...options }),
    putForm: (url, formData, options) => putForm(url, formData, { ...defaultOptions, ...options })
  };
}

// Export all functions
export {
  request,
  get,
  post,
  put,
  del as delete,
  patch,
  head,
  options,
  postJson,
  putJson,
  patchJson,
  postForm,
  putForm,
  createHttpClient
};

// Default export
export default {
  request,
  get,
  post,
  put,
  delete: del,
  patch,
  head,
  options,
  postJson,
  putJson,
  patchJson,
  postForm,
  putForm,
  createHttpClient
};