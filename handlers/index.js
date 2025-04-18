/**
 * Export all tools and handlers
 */

import { EchoTool } from './echo_tool.js';
import { KgTool } from './kg_tool.js';

// Export individual tools
export {
  EchoTool,
  KgTool
};

// Export all tools as a map
export const tools = {
  [EchoTool.name]: EchoTool.handler,
  [KgTool.name]: KgTool.handler
};
