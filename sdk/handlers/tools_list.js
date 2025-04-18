/**
 * Handler for the tools/list method
 * Implements the tools/list method according to the MCP specification
 */

/**
 * Handle the tools/list method
 * 
 * @param {object} params - The method parameters
 * @param {any} id - The request ID
 * @param {object} tools - Map of registered tools
 * @returns {object} - The handler result
 */
export function handleToolsList(params, id, tools) {
  // Create the list of tools with their metadata
  const toolsList = Object.entries(tools).map(([name, tool]) => {
    // Check if the tool is a full object with metadata or just a handler function
    const isObjectTool = typeof tool === 'object' && tool !== null;
    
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
