# JS MCP Server

JavaScript MCP Server Component with WASM SDK for easy integration and deployment.

Detailed documentation and setup instructions will be added soon.

#Setup

```sh
npm install -g @bytecodealliance/componentize-js @bytecodealliance/jco
```

#Build

```sh
jco componentize \
    server.js \
    --wit wit \
    --world-name js-mcp-server \
    --out js-mcp-server.wasm \
    --disable all

jco componentize server.js --wit wit --world-name js-mcp-server --out js-mcp-server.wasm --disable all
```