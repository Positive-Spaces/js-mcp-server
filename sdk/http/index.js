/**
 * HTTP module for the JavaScript MCP SDK
 * Exports all HTTP client functionality
 */

import * as httpClient from './http-client.js';

// Re-export all named exports
export const {
  request,
  get,
  post,
  put,
  del,
  delete: deleteRequest, // Rename for clarity since 'delete' is a reserved word
  patch,
  head,
  options,
  postJson,
  putJson,
  patchJson,
  postForm,
  putForm,
  createHttpClient
} = httpClient;

// Export the default object as well
export default httpClient.default;
