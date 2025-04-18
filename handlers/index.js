/**
 * Export all tools and handlers
 */

import { EchoTool } from './echo_tool.js';
import { KgTool } from './kg_tool.js';
import { FetchDogTool } from './fetch_dog_tool.js';

// Export individual tools
export {
  EchoTool,
  KgTool,
  FetchDogTool
};

// Export all tools as a map
export const tools = {
  [EchoTool.name]: EchoTool.handler,
  [KgTool.name]: KgTool.handler,
  [FetchDogTool.name]: FetchDogTool.handler
};
