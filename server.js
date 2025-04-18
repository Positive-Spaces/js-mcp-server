/**
 * JavaScript implementation of an MCP server based on the JSON-RPC 2.0 specification
 * This implements the comapi:mcp/mcp-server@0.1.0 interface
 */

// Initialize the server
import { createMcpServer, processMessage, runCli } from './sdk/index.js';
import { EchoTool, KgTool } from './handlers/index.js';
import { FetchDogTool } from './handlers/fetch_dog_tool.js';

// Create and initialize the server
createMcpServer({
  serverInfo: {
    name: "JavaScript MCP Server",
    version: "1.0.0"
  },
  tools: {
    // Add the echo tool with its full metadata
    [EchoTool.name]: EchoTool,
    [KgTool.name]: KgTool,
    [FetchDogTool.name]: FetchDogTool
  },
  handlers: {
    // Custom handlers (optional)
    // These will override the default handlers
  }
});

// Export the json-rpc-receive interface
export const jsonRpcReceive = {
  async receiveMessage(message) {    
    return await processMessage(message);
  }
};

// Export the wasi:cli/run interface
export const run = {
  run(ctx) {
    return runCli(ctx);
  }
};