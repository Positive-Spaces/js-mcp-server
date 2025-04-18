/**
 * Fetch Dog Tool
 * A simple example tool that demonstrates using the HTTP client
 */

import { get } from '../sdk/http/index.js';
import { jsonRpc } from '../sdk';

/**
 * Handle the fetch dog tool request
 * Returns a random dog image URL from the Dog API
 * 
 * @param {object} parameters - The tool parameters (unused in this case)
 * @returns {object} - The tool result with dog image URL
 */
export async function handleTool(parameters) {
  console.log('fetch_dog tool called with parameters:', parameters);
  console.log('Starting HTTP request to Dog API...');
  
  try {
    console.log('Making GET request to: https://dog.ceo/api/breeds/image/random');
    
    // Make a simple GET request to the Dog API with JSON parsing
    const response = await get('https://dog.ceo/api/breeds/image/random', { json: true });
    
    console.log('Dog API request successful');
    console.log('Dog API raw response:', JSON.stringify(response));
    console.log('Dog API message:', response?.message);
    console.log('Dog API status:', response?.status);
    
    // Return the result
    return {
      image_url: response.message,
      status: response.status
    };
  } catch (error) {
    console.error('Error fetching dog image:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    
    // Return an error message in a format suitable for display
    return {
      error: `Failed to fetch dog image: ${error.message}`,
      error_details: error.stack
    };
  }
}

/**
 * Get the tool name
 * 
 * @returns {string} - The tool name
 */
export function getToolName() {
  return 'fetch_dog';
}

/**
 * Get the tool description
 * 
 * @returns {string} - The tool description
 */
export function getToolDescription() {
  return 'Fetches a random dog image from the Dog API';
}

/**
 * Get the tool input schema
 * 
 * @returns {object} - The tool input schema
 */
export function getToolSchema() {
  return {
    type: 'object',
    properties: {}
  };
}

// Export the tool object
export const FetchDogTool = {
  handler: handleTool,
  name: getToolName(),
  description: getToolDescription(),
  schema: getToolSchema()
};
