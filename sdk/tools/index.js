/**
 * Tools handling for MCP server
 * Implements the tools/call and tools/list methods according to the MCP specification
 */

/**
 * Handle the tools/call method
 * 
 * @param {object} params - The method parameters
 * @param {any} id - The request ID
 * @param {object} tools - Map of registered tools
 * @returns {object} - The handler result
 */
export function handleToolsCall(params, id, tools) {
  const { name, parameters } = params || {};
  
  // Validate parameters
  if (!name) {
    return {
      error: {
        code: -32602,
        message: "Missing tool name",
        data: "The 'name' parameter is required"
      }
    };
  }
  
  // Find the tool handler
  const toolHandler = tools[name];
  if (!toolHandler) {
    return {
      error: {
        code: -32602,
        message: "Invalid tool",
        data: `Tool '${name}' not found or not available`
      }
    };
  }
  
  try {
    // Check if the tool is a full definition or just a handler function
    const handler = typeof toolHandler === 'function' ? toolHandler : toolHandler.handler;
    
    if (!handler || typeof handler !== 'function') {
      return {
        error: {
          code: -32603,
          message: "Tool implementation error",
          data: `Tool '${name}' does not have a valid handler function`
        }
      };
    }
    
    // Call the tool handler
    const result = handler(parameters || {});
    return { result };
  } catch (error) {
    return {
      error: {
        code: -32603,
        message: "Tool execution error",
        data: error.message
      }
    };
  }
}

/**
 * Handle the tools/list method
 * 
 * @param {object} params - The method parameters
 * @param {any} id - The request ID
 * @param {object} tools - Map of registered tools
 * @returns {object} - The handler result
 */
export function handleToolsList(params, id, tools) {
  const toolNames = Object.keys(tools);
  
  // Create the list of tools with their metadata
  const toolsList = toolNames.map(name => {
    const tool = tools[name];
    const isObjectTool = typeof tool === 'object';
    
    return {
      name,
      description: isObjectTool && tool.description ? tool.description : `Tool: ${name}`,
      inputSchema: isObjectTool && tool.inputSchema ? tool.inputSchema : {
        type: "object",
        properties: {
          text: {
            type: "string",
            description: "Input text"
          }
        }
      }
    };
  });
  
  return {
    result: {
      tools: toolsList
    }
  };
}

/**
 * Get a list of available tools
 * 
 * @param {object} tools - Map of registered tools
 * @returns {string[]} - Array of tool names
 */
export function getAvailableTools(tools) {
  return Object.keys(tools);
}

/**
 * Get tool schemas for all registered tools
 * 
 * @param {object} tools - Map of registered tools
 * @returns {object} - Map of tool schemas
 */
export function getToolSchemas(tools) {
  const schemas = {};
  
  for (const [name, tool] of Object.entries(tools)) {
    if (typeof tool === 'object' && tool.inputSchema) {
      schemas[name] = tool.inputSchema;
    } else {
      // Create a default schema for tools without a defined schema
      schemas[name] = {
        type: "object",
        properties: {
          text: {
            type: "string",
            description: "Input text"
          }
        }
      };
    }
  }
  
  return schemas;
}

/**
 * Get tool descriptions for all registered tools
 * 
 * @param {object} tools - Map of registered tools
 * @returns {object} - Map of tool descriptions
 */
export function getToolDescriptions(tools) {
  const descriptions = {};
  
  for (const [name, tool] of Object.entries(tools)) {
    if (typeof tool === 'object' && tool.description) {
      descriptions[name] = tool.description;
    } else {
      descriptions[name] = `Tool: ${name}`;
    }
  }
  
  return descriptions;
}

/**
 * Register a tool with the MCP server
 * 
 * @param {string} name - The tool name
 * @param {function|object} tool - The tool implementation or handler function
 * @param {object} tools - Map of registered tools
 */
export function registerTool(name, tool, tools) {
  tools[name] = tool;
}
