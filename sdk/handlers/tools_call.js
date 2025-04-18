/**
 * Handler for the tools/call method
 * Implements the tools/call method according to the MCP specification
 */

/**
 * Handle the tools/call method for MCP
 * 
 * @param {object} params - The method parameters
 * @param {any} id - The request ID
 * @param {object} tools - Map of registered tools
 * @returns {object} - The handler result
 */
export async function handleToolsCall(params, id, tools) {
  console.log("tools/call handler called with params:", JSON.stringify(params));
  console.log("Available tools:", Object.keys(tools));
  
  // Extract the tool name and arguments from the params
  const { name, arguments: toolArguments } = params || {};
  
  // Validate parameters
  if (!name) {
    console.log("tools/call error: Missing tool name");
    return {
      error: {
        code: -32602,
        message: "Invalid params for tools/call: expected 'name' and 'arguments'",
        data: "The 'name' parameter is required"
      }
    };
  }
  
  // Find the tool handler
  const toolHandler = tools[name];
  if (!toolHandler) {
    console.log(`tools/call error: Tool not found: ${name}`);
    return {
      error: {
        code: -32601,
        message: `Tool not found: ${name}`,
        data: `Tool '${name}' not found or not available`
      }
    };
  }
  
  try {
    // Check if the tool is a full definition or just a handler function
    const handler = typeof toolHandler === 'function' ? toolHandler : toolHandler.handler;
    
    if (!handler || typeof handler !== 'function') {
      console.log(`tools/call error: Tool implementation error for ${name}`);
      return {
        error: {
          code: -32603,
          message: "Tool implementation error",
          data: `Tool '${name}' does not have a valid handler function`
        }
      };
    }
    
    // Call the tool handler with the arguments
    console.log(`Calling tool ${name} with arguments:`, JSON.stringify(toolArguments || {}));
    // Add await here to properly handle async tool handlers
    const result = await handler(toolArguments || {});
    console.log(`Tool ${name} raw result:`, JSON.stringify(result));
    
    // Format the response according to MCP spec, matching the Rust SDK
    // Convert the result to a pretty-printed string
    const jsonStr = JSON.stringify(result, null, 2);
    
    // Wrap the response in the correct format with type "text"
    const formattedResult = {
      content: [
        {
          type: "text",
          text: jsonStr
        }
      ],
      isError: false
    };
    
    console.log(`Tool ${name} formatted result:`, JSON.stringify(formattedResult));
    
    return {
      result: formattedResult
    };
  } catch (error) {
    console.log(`tools/call error: ${error.message}`);
    return {
      error: {
        code: -32603,
        message: "Tool execution error",
        data: error.message
      }
    };
  }
}
