# OData Filter Implementation Guide

## How It Works

### 1. OData Request Flow

When DataSphere makes an OData request:
```
GET /cc/MappingTable?$filter=mappingTableId eq '123'&$top=10&$skip=5
```

**CAP Framework Processing:**
- CAP automatically parses OData query parameters
- Converts `$filter` to CQN (Common Query Notation) in `req.query.where`
- Converts `$top` to `req.query.limit.val`
- Converts `$skip` to `req.query.offset.val`
- Converts `$select` to `req.query.SELECT.columns`

### 2. READ Event Handler Execution

The `srv.on('READ', 'MappingTable', ...)` handler is triggered:

```javascript
// 1. Extract filter values for SOAP request optimization
const filterValues = extractFilterValues(req.query.where, ['mappingTableId', 'mappingTableClassId']);

// 2. Use filter values in SOAP envelope if available
if (filterValues.mappingTableId) {
  mappingTableIds = [filterValues.mappingTableId];
}

// 3. Call SOAP service
const response = await executeHttpRequest(...);

// 4. Parse SOAP response
let parsedResponse = parseMappingTableFindResponse(response?.data);

// 5. Apply OData filters to response (post-filtering)
if (req.query?.where) {
  parsedResponse = applyFilters(parsedResponse, req.query.where);
}

// 6. Apply pagination
parsedResponse = applyPagination(parsedResponse, req.query?.limit?.val, req.query?.offset?.val);

// 7. Return filtered results
return parsedResponse;
```

### 3. Filter Processing Strategy

**Two-Phase Filtering:**

1. **SOAP Request Optimization (Phase 1):**
   - Extract filter values for `mappingTableId` and `mappingTableClassId`
   - Include these in SOAP request to reduce data transfer
   - Only works for fields that SOAP service supports

2. **Response Filtering (Phase 2):**
   - Apply all OData filters to the parsed response
   - Supports complex filters (and, or, not, comparisons, etc.)
   - Ensures OData compliance regardless of SOAP service capabilities

## Supported OData Filter Operations

### Comparison Operators
- `eq` / `=` - Equals
- `ne` / `!=` / `<>` - Not equals
- `gt` / `>` - Greater than
- `ge` / `>=` - Greater than or equal
- `lt` / `<` - Less than
- `le` / `<=` - Less than or equal

### String Operators
- `contains` / `like` - Contains substring
- `startswith` - Starts with
- `endswith` - Ends with

### Logical Operators
- `and` - Logical AND
- `or` - Logical OR
- `not` - Logical NOT

### Collection Operators
- `in` - Value in collection

## Example OData Queries

### Simple Filter
```
GET /cc/MappingTable?$filter=mappingTableId eq '123'
```

### Multiple Conditions
```
GET /cc/MappingTable?$filter=mappingTableClassId eq 'MTC_001' and owner eq 'DTE01'
```

### Date Range
```
GET /cc/MappingTable?$filter=start ge 2024-01-01T00:00:00Z and end le 2024-12-31T23:59:59Z
```

### Numeric Comparison
```
GET /cc/MappingTable?$filter=percentOfSubscription gt 20
```

### String Contains
```
GET /cc/MappingTable?$filter=contains(mappingTableClassId, 'MTC')
```

### Combined with Pagination
```
GET /cc/MappingTable?$filter=mappingTableClassId eq 'MTC_001'&$top=10&$skip=20
```

### Field Selection
```
GET /cc/MappingTable?$select=mappingTableId,mappingTableClassId,owner
```

## DataSphere Integration

### Step 1: Create OData Connection
1. In DataSphere, go to Connections
2. Create new OData connection
3. Enter service URL: `https://your-service.cfapps.eu10.hana.ondemand.com/cc`
4. Configure authentication (OAuth2 via XSUAA)

### Step 2: Import Entities
1. Select entities to import:
   - `ContractFind`
   - `MappingTable`
2. DataSphere will discover entity structure from metadata

### Step 3: Use Filters in Data Flows
- DataSphere can use standard OData filters
- Filters are automatically processed by the service
- Results are returned in OData format

### Step 4: Schedule Data Replication
- Set up scheduled imports
- Filters can be applied in import configuration
- Data is replicated to DataSphere tables

## Implementation Details

### Filter Extraction (`extractFilterValues`)
- Parses CQN where clause
- Extracts values for specific fields
- Used to optimize SOAP requests

### Filter Application (`applyFilters`)
- Evaluates CQN conditions against data
- Supports all OData filter operations
- Returns filtered array

### Pagination (`applyPagination`)
- Applies `$top` (limit) and `$skip` (offset)
- Handles edge cases (negative values, etc.)

### Field Selection (`applySelect`)
- Applies `$select` to return only requested fields
- Maintains entity structure

## Testing

### Using Postman
```
GET http://localhost:4004/cc/MappingTable?$filter=mappingTableId eq '123'
```

### Using cURL
```bash
curl "http://localhost:4004/cc/MappingTable?\$filter=mappingTableId eq '123'"
```

### Using Browser
Navigate to:
```
http://localhost:4004/cc/MappingTable?$filter=mappingTableId eq '123'
```

## Performance Considerations

1. **SOAP Request Optimization:**
   - Always extract `mappingTableId` and `mappingTableClassId` from filters
   - Include in SOAP request to reduce data transfer
   - SOAP service filters are more efficient than post-filtering

2. **Post-Filtering:**
   - Applied after SOAP response is parsed
   - Supports complex filters not available in SOAP service
   - May process more data than necessary

3. **Pagination:**
   - Always apply `$top` and `$skip` after filtering
   - Reduces response size
   - Improves performance for large datasets

## Troubleshooting

### Filters Not Working
- Check that filter syntax is correct
- Verify field names match entity definition
- Check console logs for filter parsing errors

### Performance Issues
- Ensure SOAP request includes filter values when possible
- Use `$top` to limit result size
- Consider caching for frequently accessed data

### DataSphere Connection Issues
- Verify service URL is correct
- Check authentication configuration
- Ensure service is deployed and accessible
