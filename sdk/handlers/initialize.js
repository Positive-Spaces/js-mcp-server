/**
 * Initialize handler for MCP server
 * Implements the initialize method according to the MCP specification
 */

/**
 * Handle the initialize method
 * 
 * @param {object} params - The method parameters
 * @param {any} id - The request ID
 * @returns {object} - The handler result
 */
export default function handleInitialize(params, id) {
  // Extract protocol version if provided
  const protocolVersion = params?.protocolVersion;
  
  // Validate protocol version according to MCP spec
  if (!protocolVersion) {
    return {
      error: {
        code: -32602,
        message: "Missing protocol version"
      }
    };
  }
  
  if (protocolVersion !== "2024-11-05") {
    return {
      error: {
        code: -32002,
        message: "Unsupported protocol version"
      }
    };
  }
  
  // Extract client info
  const clientInfo = params?.clientInfo || { name: "Unknown Client", version: "Unknown" };
  
  // Return successful initialization response
  return {
    result: {
      serverInfo: {
        name: "JavaScript MCP Server",
        version: "1.0.0"
      },
      protocolVersion: "2024-11-05",
      capabilities: {
        tools: {
          listChanged: true
        },
        logging: {}
      }
    }
  };
}
