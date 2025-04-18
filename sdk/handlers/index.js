/**
 * Export all MCP method handlers
 */

import handleInitialize from './initialize.js';
import handlePing from './ping.js';
import { handleToolsCall } from './tools_call.js';
import { handleToolsList } from './tools_list.js';
import { handleInitialized } from './initialized.js';

// Export all handlers
export {
  handleInitialize,
  handlePing,
  handleToolsCall,
  handleToolsList,
  handleInitialized
};

// Export default handlers map
export const defaultHandlers = {
  'initialize': handleInitialize,
  'ping': handlePing,
  'tools/call': handleToolsCall,
  'tools/list': handleToolsList,
  'notifications/initialized': handleInitialized
};
