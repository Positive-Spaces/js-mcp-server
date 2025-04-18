/**
 * Ping handler for MCP server
 * Implements the ping method according to the MCP specification
 */

/**
 * Handle the ping method
 * 
 * @param {object} params - The method parameters
 * @param {any} id - The request ID
 * @returns {object} - The handler result
 */
export default function handlePing(params, id) {
  // Simple ping implementation that returns "pong"
  return {
    result: "pong"
  };
}
