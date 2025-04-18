/**
 * JavaScript MCP SDK
 * Main entry point for creating MCP server components
 */

import * as jsonRpc from './json-rpc.js';
import { defaultHandlers } from './handlers/index.js';
import { getAvailableTools } from './tools/index.js';
import * as http from './http/index.js';

// Global server instance
let mcpServer = null;

/**
 * Create an MCP server with customizable handlers and tools
 * 
 * @param {object} options - Configuration options
 * @param {object} options.handlers - Custom method handlers
 * @param {object} options.tools - Custom tool implementations
 * @param {object} options.serverInfo - Server information
 * @returns {object} - MCP server instance
 */
export function createMcpServer(options = {}) {
  // Merge default handlers with custom handlers
  const handlers = { ...defaultHandlers, ...options.handlers };
  
  // Register tools
  const tools = options.tools || {};
  
  // Get the tools/call and tools/list handlers
  const toolsCallHandler = handlers['tools/call'];
  const toolsListHandler = handlers['tools/list'];
  
  // Update the handlers to pass the tools
  if (toolsCallHandler) {
    handlers['tools/call'] = (params, id) => toolsCallHandler(params, id, tools);
  }
  
  if (toolsListHandler) {
    handlers['tools/list'] = (params, id) => toolsListHandler(params, id, tools);
  }
  
  // Server info
  const serverInfo = options.serverInfo || {
    name: "JavaScript MCP Server",
    version: "1.0.0"
  };
  
  // Update initialize handler with custom server info
  const originalInitializeHandler = handlers['initialize'];
  handlers['initialize'] = (params, id) => {
    const result = originalInitializeHandler(params, id);
    if (result.result) {
      result.result.serverInfo = serverInfo;
      
      // Add tools capability if there are tools available
      if (Object.keys(tools).length > 0) {
        if (!result.result.capabilities) {
          result.result.capabilities = {};
        }
        
        result.result.capabilities.tools = {
          listChanged: true
        };
      }
    }
    return result;
  };
  
  /**
   * Process a JSON-RPC message
   * 
   * @param {string} message - The JSON-RPC message
   * @returns {string} - The JSON-RPC response
   */
  async function processMessage(message) {
    console.log("Processing message:", message);
    
    try {
      const request = JSON.parse(message);
      console.log("Parsed request:", JSON.stringify(request, null, 2));
      
      // Handle batch requests
      if (Array.isArray(request)) {
        console.log("Handling batch request with", request.length, "requests");
        const responses = await Promise.all(request.map(req => processRequest(req)));
        // Filter out null responses (notifications)
        const filteredResponses = responses.filter(res => res !== null);
        console.log("Filtered responses:", JSON.stringify(filteredResponses, null, 2));
        
        const responseStr = filteredResponses.length > 0 ? JSON.stringify(filteredResponses) : '{}';
        console.log("Batch response:", responseStr);
        return responseStr;
      }
      
      // Handle single request
      console.log("Handling single request for method:", request.method);
      const response = await processRequest(request);
      
      // For notifications (no response needed), we still need to return a valid JSON string
      // This is because the Rust host expects a valid JSON response
      if (response === null) {
        console.log("Notification received, returning empty JSON object");
        return "{}";  // Return empty JSON object instead of empty string
      }
      
      const responseStr = JSON.stringify(response);
      console.log("Response:", responseStr);
      return responseStr;
    } catch (error) {
      console.error("Error processing message:", error);
      // Parse error according to JSON-RPC 2.0 spec
      const errorResponse = jsonRpc.createErrorResponse(
        jsonRpc.ERROR_CODES.PARSE_ERROR,
        "Parse error",
        null,
        error.message
      );
      console.log("Error response:", JSON.stringify(errorResponse, null, 2));
      return JSON.stringify(errorResponse);
    }
  }
  
  /**
   * Process a single JSON-RPC request
   * 
   * @param {object} request - The JSON-RPC request
   * @returns {object|null} - The JSON-RPC response or null for notifications
   */
  async function processRequest(request) {
    console.log("Processing request for method:", request.method, "with id:", request.id);
    
    // Validate JSON-RPC request
    if (request.jsonrpc !== "2.0") {
      console.log("Invalid JSON-RPC version:", request.jsonrpc);
      return jsonRpc.createErrorResponse(
        jsonRpc.ERROR_CODES.INVALID_REQUEST,
        "Invalid Request",
        request.id || null,
        "The JSON sent is not a valid Request object"
      );
    }
    
    // Special handling for notifications/initialized
    if (request.method === 'notifications/initialized') {
      console.log('Special handling for notifications/initialized method');
      // For the initialized notification, always return null
      // This matches the Rust SDK's behavior
      return null;
    }
    
    // Check if this is a notification (no id)
    const isNotification = request.id === undefined || request.id === null;
    if (isNotification) {
      console.log("Request is a notification (no id)");
    }
    
    // Find the method handler
    const handler = handlers[request.method];
    if (!handler) {
      console.log(`Method not found: ${request.method}`);
      // Method not found
      return isNotification ? null : jsonRpc.createErrorResponse(
        jsonRpc.ERROR_CODES.METHOD_NOT_FOUND,
        "Method not found",
        request.id,
        `The method ${request.method} does not exist / is not available`
      );
    }
    
    try {
      console.log(`Calling handler for method: ${request.method}`);
      // Call the handler - use await to handle async handlers
      const result = await handler(request.params, request.id);
      console.log(`Handler result for ${request.method}:`, JSON.stringify(result, null, 2));
      
      // For notifications, return null (no response needed)
      if (isNotification) {
        console.log(`Notification received: ${request.method}, returning null`);
        return null;
      }
      
      // Check if the handler returned an error
      if (result.error) {
        console.log(`Handler returned error for ${request.method}:`, JSON.stringify(result.error, null, 2));
        return jsonRpc.createErrorResponse(
          result.error.code,
          result.error.message,
          request.id,
          result.error.data
        );
      }
      
      // Return successful result
      console.log(`Returning success response for ${request.method}`);
      return jsonRpc.createSuccessResponse(result.result, request.id);
    } catch (error) {
      console.error(`Error executing handler for ${request.method}:`, error);
      // Method execution error
      return isNotification ? null : jsonRpc.createErrorResponse(
        jsonRpc.ERROR_CODES.INTERNAL_ERROR,
        "Internal error",
        request.id,
        error.message
      );
    }
  }
  
  /**
   * Send a notification to the client
   * 
   * @param {string} method - The notification method
   * @param {object} params - The notification parameters
   * @param {function} sendMessage - Function to send the message
   */
  function sendNotification(method, params, sendMessage) {
    if (!sendMessage) {
      console.error("Cannot send notification: send-message function not provided");
      return;
    }
    
    const notification = {
      jsonrpc: "2.0",
      method: method,
      params: params
    };
    
    sendMessage(JSON.stringify(notification));
  }
  
  // Create the server instance
  const server = {
    processMessage,
    processRequest,
    handlers,
    tools,
    getAvailableTools: () => getAvailableTools(tools),
    sendNotification
  };
  
  // Store the server instance globally
  mcpServer = server;
  
  return server;
}

/**
 * Get the global MCP server instance
 * 
 * @returns {object} - The global MCP server instance
 */
export function getMcpServer() {
  return mcpServer;
}

/**
 * Process a JSON-RPC message using the global MCP server
 * 
 * @param {string} message - The JSON-RPC message
 * @returns {string} - The JSON-RPC response
 */
export function processMessage(message) {
  if (!mcpServer) {
    throw new Error("MCP server not initialized");
  }
  
  return mcpServer.processMessage(message);
}

/**
 * Run the MCP server with CLI context
 * 
 * @param {object} ctx - The CLI context
 * @returns {number} - Exit code
 */
export function runCli(ctx) {
  try {
    if (!mcpServer) {
      throw new Error("MCP server not initialized");
    }
    
    console.log("JavaScript MCP Server started");
    
    // Set up send-message function
    const sendMessage = (message) => {
      ctx.stdout.writeSync(new TextEncoder().encode(message + "\n"));
    };
    
    // Read from stdin
    const stdin = ctx.stdin;
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    
    // Buffer to accumulate input
    let buffer = "";
    
    // Read loop
    while (true) {
      const chunk = new Uint8Array(4096);
      const bytesRead = stdin.read(chunk);
      
      // Check for EOF
      if (bytesRead === 0) {
        break;
      }
      
      // Decode the chunk and add to buffer
      buffer += decoder.decode(chunk.subarray(0, bytesRead));
      
      // Process complete JSON-RPC messages
      try {
        // Try to parse as JSON to see if we have a complete message
        const input = JSON.parse(buffer);
        
        // Process the message
        const response = processMessage(buffer);
        
        // Write response to stdout if not empty (skip notifications)
        if (response && response.length > 0) {
          ctx.stdout.writeSync(encoder.encode(response + "\n"));
        }
        
        // Clear the buffer
        buffer = "";
      } catch (e) {
        // Not a complete JSON message yet, continue reading
        if (!(e instanceof SyntaxError)) {
          // If it's not a JSON parsing error, it's an actual error
          console.error("Error processing input:", e);
          
          // Send error response
          const errorResponse = JSON.stringify({
            jsonrpc: "2.0",
            error: {
              code: -32603,
              message: "Internal error",
              data: e.message,
            },
            id: null,
          });
          
          ctx.stdout.writeSync(encoder.encode(errorResponse + "\n"));
          buffer = "";
        }
      }
    }
    
    console.log("JavaScript MCP Server shutting down");
    return 0;
  } catch (error) {
    console.error("Fatal error:", error);
    return 1;
  }
}

// Export everything from json-rpc
export { jsonRpc };

// Export HTTP client
export { http };
