# JS MCP Server

JavaScript MCP Server Component with WASM SDK for easy integration and deployment.

## Setup

To get started with the JS MCP Server, follow these steps:

```sh
git clone https://github.com/justin-echternach/js-mcp-server.git
cd js-mcp-server
npm install -g @bytecodealliance/componentize-js @bytecodealliance/jco
npm install
```

## Build

To build the project and generate the WebAssembly module:

```sh
npm run build
```

This will bundle the JavaScript code using Vite and componentize it into `dist/js-mcp-server.wasm`.

## Customization

You can customize the server by adding or modifying handlers (also referred to as tools). Handlers are registered in the `server.js` file and are located in the `handlers` directory. To add a new handler:

1. Create a new JavaScript file in the `handlers` directory with your handler implementation.
2. Import your handler in `server.js`.
3. Add your handler to the `tools` object in the `createMcpServer` function call, similar to how `EchoTool` and `KgTool` are added.

For example, to add a new handler named `MyCustomTool`:

```javascript
// In server.js
import { MyCustomTool } from './handlers/index.js';

createMcpServer({
  serverInfo: {
    name: "JavaScript MCP Server",
    version: "1.0.0"
  },
  tools: {
    [EchoTool.name]: EchoTool,
    [KgTool.name]: KgTool,
    [MyCustomTool.name]: MyCustomTool
  },
  handlers: {
    // Custom handlers (optional)
  }
});