import { query } from "comapi:postgres/query@0.1.0";
import { sendMessage } from "comapi:mcp/json-rpc-send@0.1.0"
import { jsonRpc } from "../sdk";

/**
 * Knowledge Graph lookup entity Tool for MCP Server
 * Takes input entity name filter and returns entity details
 */

/**
 * Handle the echo tool request
 *
 * @param {object} parameters - The tool parameters
 * @returns {object} - The tool result
 */
export async function handleTool(parameters) {
  const entityFilter = parameters?.entityFilter || "";

  try {
    // Build the query with parameterized input
    const sqlQuery = `
      SELECT e.id, e.type, e.name, e.properties, 
             json_agg(json_build_object(
               'relationship_type', r.type,
               'target_entity', te.name,
               'target_type', te.type,
               'properties', r.properties
             )) as relationships
      FROM kg_entities e
      LEFT JOIN kg_relationships r ON e.id = r.from_id
      LEFT JOIN kg_entities te ON r.to_id = te.id
      WHERE e.name ILIKE $1
      GROUP BY e.id, e.type, e.name, e.properties
      LIMIT 10
    `;
    // Create the parameter with wildcard search
    const inputValue = `%${entityFilter}%`;
    // This is the proper way to handle the PgValue enum/variant right now
    const params = [{ tag: 'text', val: inputValue }];

    console.log("Params:", params);
    console.log("About to execute query");
    // Execute the query using the imported function
    const result = await query(sqlQuery, params);
    console.log("Query executed");

    console.log("Result:", result);
    console.log("Result type:", typeof result);
    if (result && typeof result === 'object') {
      console.log("Result keys:", Object.keys(result));
    }

    // Process the result based on its actual structure
    // NOTE: This first branch is how it comes through from the postgres bridge
    // jco/compenitize automatically strip the Result<> part
    if (Array.isArray(result)) {
      // If result is directly an array, process it
      console.log("Result is an array with length:", result.length);
      
      const entities = result.map((row) => {
        console.log("Processing row:", row);
        
        // Extract values from the row entries
        // The row is an array of objects with column-name and value properties
        const rowData = {};
        
        // Process each entry in the row
        for (const entry of row) {
          if (entry && entry.columnName) {
            // Extract the value based on its type
            let value = null;
            
            if (entry.value && entry.value.tag === "text") {
              value = entry.value.val;
              console.log(`Text value for ${entry.columnName}: ${value}`);
            } else if (entry.value && entry.value.tag === "json") {
              console.log(`JSON value for ${entry.columnName}: ${entry.value.val}`);
              try {
                value = JSON.parse(entry.value.val);
                console.log(`Parsed JSON for ${entry.columnName}:`, value);
              } catch (e) {
                console.error(`Error parsing JSON for ${entry.columnName}:`, e);
                value = entry.value.val; // Use the raw string if parsing fails
              }
            } else if (entry.value) {
              value = entry.value.val; // Use the raw value for other types
              console.log(`Other value for ${entry.columnName}: ${value}`);
            } else {
              console.log(`Null value for ${entry.columnName}`);
            }
            
            rowData[entry.columnName] = value;
          }
        }
        
        console.log("Extracted row data:", rowData);
        
        // Convert the row to a more friendly format
        const entity = {
          id: rowData.id || "unknown",
          type: rowData.type || "",
          name: rowData.name || "",
          properties: rowData.properties || {},
          relationships: rowData.relationships || [],
        };

        // Handle case where there are no relationships (null in json_agg)
        if (
          entity.relationships && 
          entity.relationships.length === 1 &&
          entity.relationships[0] === null
        ) {
          entity.relationships = [];
        }

        return entity;
      });

      // Send a JSON string message via SSE
      // sendMessage(JSON.stringify({
      //   type: 'test',
      //   entityDetail: entities
      // }));
      
      return { entityDetail: entities };
    } 
    else if (result && typeof result === 'object') {
      // Check for Result<T, E> pattern with isOk/ok properties
      if (result.isOk === true && Array.isArray(result.ok)) {
        console.log("Found Result<T, E> pattern with ok array of length:", result.ok.length);
        
        const entities = result.ok.map((row) => {
          console.log("Processing row from result.ok:", row);
          
          // If row is an array of column entries
          if (Array.isArray(row)) {
            const rowData = {};
            
            // Process each entry in the row
            for (const entry of row) {
              if (entry && entry.columnName) {
                // Extract the value based on its type
                let value = null;
                
                if (entry.value && entry.value.tag === "text") {
                  value = entry.value.val;
                  console.log(`Text value for ${entry.columnName}: ${value}`);
                } else if (entry.value && entry.value.tag === "json") {
                  console.log(`JSON value for ${entry.columnName}: ${entry.value.val}`);
                  try {
                    value = JSON.parse(entry.value.val);
                    console.log(`Parsed JSON for ${entry.columnName}:`, value);
                  } catch (e) {
                    console.error(`Error parsing JSON for ${entry.columnName}:`, e);
                    value = entry.value.val; // Use the raw string if parsing fails
                  }
                } else if (entry.value) {
                  value = entry.value.val; // Use the raw value for other types
                  console.log(`Other value for ${entry.columnName}: ${value}`);
                } else {
                  console.log(`Null value for ${entry.columnName}`);
                }
                
                rowData[entry.columnName] = value;
              }
            }
            
            console.log("Extracted row data from result.ok:", rowData);
            
            // Convert the row to a more friendly format
            const entity = {
              id: rowData.id || "unknown",
              type: rowData.type || "",
              name: rowData.name || "",
              properties: rowData.properties || {},
              relationships: rowData.relationships || [],
            };

            // Handle case where there are no relationships (null in json_agg)
            if (
              entity.relationships && 
              entity.relationships.length === 1 &&
              entity.relationships[0] === null
            ) {
              entity.relationships = [];
            }

            return entity;
          } 
          else {
            // If row is a direct object with properties
            const entity = {
              id: row.id || "unknown",
              type: row.type || "",
              name: row.name || "",
              properties: row.properties || {},
              relationships:
                row.relationships && row.relationships !== "null"
                  ? row.relationships
                  : [],
            };

            // Handle case where there are no relationships (null in json_agg)
            if (
              entity.relationships && 
              entity.relationships.length === 1 &&
              entity.relationships[0] === null
            ) {
              entity.relationships = [];
            }

            return entity;
          }
        });        

        // Send a JSON string message via SSE
        // sendMessage(JSON.stringify({
        //   type: 'test',
        //   entityDetail: entities
        // }));
        
        return { entityDetail: entities };
      }
      else if (result.isOk === false && result.err) {
        // Handle error case from Result<T, E> pattern
        console.error("Database query error from result.err:", result.err);
        return {
          error: `Database query failed: ${
            result.err && result.err.message ? result.err.message : "Unknown error"
          }`,
        };
      }
      else {
        // Unknown structure - log it and return an error
        console.error("Unrecognized result structure:", result);
        return {
          error: "Unrecognized result structure from database query",
          debug: JSON.stringify(result)
        };
      }
    }
    else {
      // Unexpected result type
      console.error("Unexpected result type:", typeof result);
      return {
        error: `Unexpected result type: ${typeof result}`
      };
    }
  } catch (error) {
    console.error("Error in KG tool:", error);
    return {
      error: `Error processing request: ${error.message || "Unknown error"}`,
    };
  }
}

/**
 * Get the echo tool name
 *
 * @returns {string} - The tool name
 */
export function getToolName() {
  return "entityLookup";
}

/**
 * Get the echo tool description
 *
 * @returns {string} - The tool description
 */
export function getToolDescription() {
  return "Queries a database for entity details";
}

/**
 * Get the echo tool input schema
 *
 * @returns {object} - The tool input schema
 */
export function getToolSchema() {
  return {
    type: "object",
    properties: {
      entityFilter: {
        type: "string",
        description: "The entity name to lookup",
      },
    },
    required: ["entityFilter"],
  };
}

// Export the echo tool object
export const KgTool = {
  handler: handleTool,
  name: getToolName(),
  description: getToolDescription(),
  inputSchema: getToolSchema(),
};
