/**
 * JSON-RPC utilities for MCP server implementation
 * Based on JSON-RPC 2.0 specification
 */

// Error codes as per JSON-RPC 2.0 spec
export const ERROR_CODES = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
  // MCP-specific error codes
  UNSUPPORTED_PROTOCOL: -32002
};

/**
 * Create a JSON-RPC success response
 * 
 * @param {any} result - The result value
 * @param {any} id - The request ID
 * @returns {object} - The JSON-RPC success response object
 */
export function createSuccessResponse(result, id) {
  return {
    jsonrpc: "2.0",
    result,
    id
  };
}

/**
 * Create a JSON-RPC error response
 * 
 * @param {number} code - The error code
 * @param {string} message - The error message
 * @param {any} id - The request ID
 * @param {any} data - Optional error data
 * @returns {object} - The JSON-RPC error response object
 */
export function createErrorResponse(code, message, id, data = null) {
  const error = {
    code,
    message
  };
  
  if (data) {
    error.data = data;
  }
  
  return {
    jsonrpc: "2.0",
    error,
    id
  };
}

/**
 * Parse a JSON-RPC request string
 * 
 * @param {string} message - The JSON-RPC request string
 * @returns {object} - The parsed request object or error
 */
export function parseRequest(message) {
  try {
    // Trim any whitespace and check if the message is empty
    const trimmed = message.trim();
    if (trimmed.length === 0) {
      return { error: "Empty JSON-RPC message" };
    }
    
    // Try to parse the message as a JSON-RPC request
    const request = JSON.parse(trimmed);
    
    // Validate the request
    if (request.jsonrpc !== "2.0") {
      return { error: `Invalid JSON-RPC version: ${request.jsonrpc}` };
    }
    
    // Check if method is empty
    if (!request.method || request.method.length === 0) {
      return { error: "Method cannot be empty" };
    }
    
    return { request };
  } catch (e) {
    // Provide more detailed error messages for common JSON parsing errors
    return { error: `Invalid JSON-RPC message: ${e.message}` };
  }
}

/**
 * Stringify a JSON-RPC response
 * 
 * @param {object} response - The JSON-RPC response object
 * @returns {string} - The stringified response
 */
export function stringifyResponse(response) {
  try {
    return JSON.stringify(response);
  } catch (e) {
    return JSON.stringify(createErrorResponse(
      ERROR_CODES.INTERNAL_ERROR,
      "Failed to serialize response",
      null,
      e.message
    ));
  }
}
