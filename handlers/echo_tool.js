/**
 * Echo Tool for MCP Server
 * Takes input text and echoes it back
 */

/**
 * Handle the echo tool request
 * 
 * @param {object} parameters - The tool parameters
 * @returns {object} - The tool result
 */
export function handleEchoTool(parameters) {
  const text = parameters?.text || "";
  
  return {
    echo: text
  };
}

/**
 * Get the echo tool name
 * 
 * @returns {string} - The tool name
 */
export function getEchoToolName() {
  return "echo";
}

/**
 * Get the echo tool description
 * 
 * @returns {string} - The tool description
 */
export function getEchoToolDescription() {
  return "Echoes back the input text";
}

/**
 * Get the echo tool input schema
 * 
 * @returns {object} - The tool input schema
 */
export function getEchoToolSchema() {
  return {
    type: "object",
    properties: {
      text: {
        type: "string",
        description: "The text to echo back"
      }
    },
    required: ["text"]
  };
}

// Export the echo tool object
export const EchoTool = {
  handler: handleEchoTool,
  name: getEchoToolName(),
  description: getEchoToolDescription(),
  inputSchema: getEchoToolSchema()
};
