/**
 * Handler for the initialized notification
 * Implements the initialized notification according to the MCP specification
 */

/**
 * Handle the initialized notification
 * 
 * @param {object} params - The method parameters
 * @param {any} id - The request ID
 * @returns {object} - The handler result with null result for notifications
 */
export function handleInitialized(params, id) {
  console.log("notifications/initialized handler called with params:", JSON.stringify(params), "id:", id);
  
  // For notifications, return null to indicate no response should be sent
  // This matches the Rust SDK's Value::Null approach in InitializedHandler
  const result = {
    result: null
  };
  
  console.log("notifications/initialized handler returning:", JSON.stringify(result));
  return result;
}

/**
 * Get the method name for the initialized handler
 * 
 * @returns {string} - The method name
 */
export function getInitializedMethodName() {
  return "notifications/initialized";
}
