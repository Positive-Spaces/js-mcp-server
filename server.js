/**
 * JavaScript implementation of an MCP server based on the JSON-RPC 2.0 specification
 * This implements the comapi:mcp/mcp-server@0.1.0 interface
 * It also implements the wasi:cli/run@0.2.0 interface
 */

// Initialize the server
import { createMcpServer, processMessage, runCli } from './sdk/index.js';
import { EchoTool, KgTool } from './handlers/index.js';

// Create and initialize the server
createMcpServer({
  serverInfo: {
    name: "JavaScript MCP Server",
    version: "1.0.0"
  },
  tools: {
    // Add the echo tool with its full metadata
    [EchoTool.name]: EchoTool,
    [KgTool.name]: KgTool
  },
  handlers: {
    // Custom handlers (optional)
    // These will override the default handlers
    // Examples to override ... initialize, initialized, ping
  }
});

// Export the json-rpc-receive interface
export const jsonRpcReceive = {
  receiveMessage(message) {    
    return processMessage(message);
  }
};

// Export the wasi:cli/run interface
export const run = {
  run(ctx) {
    return runCli(ctx);
  }
};