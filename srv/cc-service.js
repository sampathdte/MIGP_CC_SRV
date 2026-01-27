const cds = require('@sap/cds');
const { buildChargingContractFindEnvelope, buildMappingTableEnvelope, buildCustomerDataExportImportEnvelope, buildSMTMMappingTableEnvelope } = require('./lib/soap/envelopes');
const { parseContractFindResponse, parseMappingTableFindResponse, parseCustomerDataExportResponse, parseSMTMMappingTableFindResponse, parseMappingTableFindResponseTest } = require('./lib/soap/parsers');
const { getDestination, executeHttpRequest } = require("@sap-cloud-sdk/core");
const { XMLParser } = require('fast-xml-parser');

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  parseTagValue: true,
  trimValues: true
});

const SOAP_TIMEOUT_MS = Number(process.env.SOAP_SRV_TIMEOUT_MS);
console.log(SOAP_TIMEOUT_MS, "Timeout");

const TIMEOUT_MESSAGE = 'TIMEOUT within 60 seconds exceeded';
const SOAP_ERROR_PREFIX = 'SAP CC SOAP Service respond';
const CONTRACT_FIND_BATCH_SIZE = 100;

function isTimeoutError(err) {
  return err?.code === 'ECONNABORTED' || /timeout/i.test(err?.message || '');
}

async function executeSoapRequest(destination, config) {
  const response = await executeHttpRequest(destination, {
    timeout: SOAP_TIMEOUT_MS,
    ...config
  });
  console.log(response?.data, 'SOAP Response');
  return response;
}

function logSoapResponse(eventName, response) {
  console.log(response?.data, `${eventName} response`);
}

function getSoapFaultString(err) {
  const payload = err?.response?.data ?? err?.message;
  if (typeof payload !== 'string' || !payload.includes('<')) return undefined;
  try {
    const parsed = xmlParser.parse(payload);
    const env = parsed?.Envelope || parsed?.envelope;
    const body = env?.Body || env?.body;
    const fault = body?.Fault || body?.fault;
    const faultString = fault?.faultstring || fault?.faultString;
    return typeof faultString === 'string' ? faultString : undefined;
  } catch (parseErr) {
    return undefined;
  }
}

function logSoapError(err) {
  if (err?.response?.data !== undefined) {
    const payload = err.response.data;
    console.log(`${SOAP_ERROR_PREFIX}:`, typeof payload === 'string' ? payload : JSON.stringify(payload));
    return;
  }
  console.log(`${SOAP_ERROR_PREFIX}:`, err?.message || 'Unknown error');
}

function chunkArray(values, size) {
  if (!Array.isArray(values) || size <= 0) return [];
  const chunks = [];
  for (let i = 0; i < values.length; i += size) {
    chunks.push(values.slice(i, i + size));
  }
  return chunks;
}

function buildNumericRangeIds(minValue, maxValue) {
  const start = Number(minValue);
  const end = Number(maxValue);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return [];
  const step = start <= end ? 1 : -1;
  const ids = [];
  for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
    ids.push(String(i));
  }
  return ids;
}

module.exports = cds.service.impl(async function (srv) {

  srv.on('healthCheck', async(req)=>{
    return 'Hello World';
  });

  srv.on('getSchema', async (req) => {
    try {
      const destinationName = process.env.DESTINATION;
      const url = req.data.url;
      
      if (!url) {
        req.reject(400, 'url parameter is required.');
      }

      // Get the on-premise soap destination details
      const destination = await getDestination(destinationName);
      console.log(destination, "destination");
      
      // Construct the WSDL URL
      // const wsdlUrl = `/${url}?WSDL`;
      const schemaUrl = `/${url}?xsd=core/core_schema.xsd`;

      // Make GET request to fetch WSDL
      const response = await executeHttpRequest(destination, {
        method: "GET",
        url: schemaUrl
      });
      
      if (response?.status === 200) {
        // Parse XML response to JSON
        const wsdlResponse = xmlParser.parse(response?.data);
        // Return as JSON string
        return wsdlResponse;
      } else {
        req.reject(response?.status || 500, 'Failed to retrieve WSDL');
      }

    } catch (err) {
      console.log(err.message, "getWSDL Request Error");
      req.reject(500, err.message);
    }
  });

  // Handle READ operation for ContractFind entity
  srv.on('READ', 'CP_ChargingContractFind', async (req) => {    
    try{              
      const destinationName = process.env.DESTINATION;
    
      // Get the on-premise soap destination details
      const destination = await getDestination(destinationName);

       // Extract from OData $filter (req.query.SELECT.where or req.query.where)
        const whereClause = req.query?.SELECT?.where || req.query?.where;

        // Log the structure for debugging
        if (whereClause) {
          console.log('whereClause structure:', JSON.stringify(whereClause, null, 2));
        }

      let subscriberAccountId, rootChargingContractId;

      const isFieldRef = (ref, fieldName) => {
        return Array.isArray(ref) && String(ref[0] || '').trim() === fieldName;
      };

      // Helper function to extract filter values from CQN where clause
      const extractFilterValue = (clause, fieldName) => {
        if (!clause) return undefined;

        // Handle array format: [ { xpr: [...] } ] or [ { ref: [...] }, '=', { val: '...' } ]
        if (Array.isArray(clause)) {
          // Check if array contains objects with xpr property
          for (const item of clause) {
            if (item && typeof item === 'object' && item.xpr && Array.isArray(item.xpr)) {
              const result = extractFilterValue(item.xpr, fieldName);
              if (result !== undefined) return result;
            }
            else if (item && typeof item === 'object' && item.ref && Array.isArray(item.ref)) {
              if (isFieldRef(item.ref, fieldName)) {
                continue;
              }
              const result = extractFilterValue(item.ref, fieldName);
              if (result !== undefined) return result;
            }
          }

          // Handle direct array format: [ { ref: [ 'fieldName' ] }, '=', { val: 'value' } ]
          if (clause.length === 3) {
            const fieldRef = clause[0];
            const operator = clause[1];
            const valueObj = clause[2];

            if (fieldRef && fieldRef.ref && isFieldRef(fieldRef.ref, fieldName)) {
              if ((operator === '=' || operator === 'eq' || operator === 'Equal to') && valueObj && valueObj.val !== undefined) {
                return valueObj.val;
              }
            }
          }

          // Handle nested conditions with 'and' or 'or'
          if (clause.length === 3 && (clause[1] === 'and' || clause[1] === 'or')) {
            // Recursively check left and right sides
            const leftValue = extractFilterValue(clause[0], fieldName);
            const rightValue = extractFilterValue(clause[2], fieldName);
            return leftValue || rightValue;
          }

          return undefined;
        }

        // Handle xpr (expression) format: { xpr: [ { ref: [ 'fieldName' ] }, '=', { val: 'value' } ] }
        if (clause.xpr && Array.isArray(clause.xpr)) {
          return extractFilterValue(clause.xpr, fieldName);
        }

        return undefined;
      };

      if (whereClause) {
          const extractedSubscriberAccountId = extractFilterValue(whereClause, 'subscriberAccountId');
          const extractedRootChargingContractId = extractFilterValue(whereClause, 'contractId');
          console.log(extractedSubscriberAccountId, extractedRootChargingContractId, "extractedId");
        
        if (extractedSubscriberAccountId) {
          subscriberAccountId = extractedSubscriberAccountId;
        }
        if (extractedRootChargingContractId) {
          rootChargingContractId = extractedRootChargingContractId;
        }
      }

      // Extract min/max values when filter uses >= and <= for the same field
      const extractRangeValues = (clause, fieldName) => {
        if (!clause) return {};

        if (clause.xpr && Array.isArray(clause.xpr)) {
          return extractRangeValues(clause.xpr, fieldName);
        }

        if (Array.isArray(clause)) {
          let result = {};

          // Handle nested xpr objects inside array
          for (const item of clause) {
            if (item && typeof item === 'object' && item.xpr && Array.isArray(item.xpr)) {
              const nested = extractRangeValues(item.xpr, fieldName);
              result = { ...result, ...nested };
            }
          }

          // Handle nested conditions with 'and' or 'or'
          if (clause.length === 3 && (clause[1] === 'and' || clause[1] === 'or')) {
            const leftRange = extractRangeValues(clause[0], fieldName);
            const rightRange = extractRangeValues(clause[2], fieldName);
            return { ...leftRange, ...rightRange };
          }

          // Handle flat sequences like: ref, '>=', val, 'and', ref, '<=', val
          for (let i = 0; i < clause.length - 2; i += 1) {
            const fieldRef = clause[i];
            const operator = clause[i + 1];
            const valueObj = clause[i + 2];

            if (fieldRef && fieldRef.ref && isFieldRef(fieldRef.ref, fieldName)) {
              if (valueObj && valueObj.val !== undefined) {
                if (operator === '>=' || operator === 'ge' || operator === 'Greater than or equal to') {
                  result.minValue = valueObj.val;
                }
                if (operator === '<=' || operator === 'le' || operator === 'Less than or equal to') {
                  result.maxValue = valueObj.val;
                }
              }
            }
          }

          return result;
        }

        return {};
      };

      const rangeValues = extractRangeValues(whereClause, 'subscriberAccountId');
      const minSubscriberAccountId = rangeValues?.minValue;
      const maxSubscriberAccountId = rangeValues?.maxValue;

      if (minSubscriberAccountId !== undefined || maxSubscriberAccountId !== undefined) {
        console.log(minSubscriberAccountId, maxSubscriberAccountId, "subscriberAccountId range");
      }

      if (!subscriberAccountId && minSubscriberAccountId !== undefined && maxSubscriberAccountId !== undefined) {
        if (String(minSubscriberAccountId) === String(maxSubscriberAccountId)) {
          subscriberAccountId = minSubscriberAccountId;
        }
      }

      const hasRange =
        !subscriberAccountId &&
        !rootChargingContractId &&
        minSubscriberAccountId !== undefined &&
        maxSubscriberAccountId !== undefined;

      const allContracts = [];
      let batches = [];

      if (hasRange) {
        const rangeIds = buildNumericRangeIds(minSubscriberAccountId, maxSubscriberAccountId);
        batches = chunkArray(rangeIds, CONTRACT_FIND_BATCH_SIZE);
      } else if (subscriberAccountId) {
        batches = [[subscriberAccountId]];
      } else {
        batches = [[]];
      }

      if (hasRange && batches.length === 0) {
        // Fallback to single request with min/max when range is not numeric.
        const xml = buildChargingContractFindEnvelope({
          wsse: destination,
          subscriberAccountIds: [],
          rootChargingContractId,
          minSubscriberAccountId,
          maxSubscriberAccountId
        });

        const response = await executeSoapRequest(destination, {
          method: "POST",
          url: '/contractProvisioning',
          headers: {
            'Content-Type': 'text/xml; charset=utf-8',
            'SOAPAction': 'chargingContractFind'
          },
          data: xml
        });
        logSoapResponse('CP_ChargingContractFind', response);
        return parseContractFindResponse(response?.data);
      }

      for (const batchIds of batches) {
        const xml = buildChargingContractFindEnvelope({
          wsse: destination,
          subscriberAccountIds: batchIds,
          rootChargingContractId
        });

        const response = await executeSoapRequest(destination, {
          method: "POST",
          url: '/contractProvisioning',
          headers: {
            'Content-Type': 'text/xml; charset=utf-8',
            'SOAPAction': 'chargingContractFind'
          },
          data: xml
        });
        logSoapResponse('CP_ChargingContractFind', response);

        const parsedResponse = parseContractFindResponse(response?.data);
        if (Array.isArray(parsedResponse)) {
          allContracts.push(...parsedResponse);
        }
      }

      return allContracts;
    }catch(err){
      logSoapError(err);
      if (isTimeoutError(err)) {
        req.reject(504, TIMEOUT_MESSAGE);
      }
      const faultString = getSoapFaultString(err);
      const message = faultString || err.message || 'Internal Server Error';
      console.log(message, "Contract Find Request Error");
      const statusCode = err?.status || err?.statusCode || 500;
      req.reject(statusCode, message);
    }
  });

  // Handle READ operation for MappingTable entity
  srv.on('READ', 'Catalog_MappingTableFind', async (req) => {
    try {
      const destinationName = process.env.DESTINATION;
      // Get the on-premise soap destination details
      const destination = await getDestination(destinationName);

      // Extract parameters from query or request data
      const mappingTableIds = req.query?.mappingTableIds || req.data?.mappingTableIds || [];
      const mappingTableClassId = req.query?.mappingTableClassId || req.data?.mappingTableClassId || [];
      
      let xml;
       xml = buildMappingTableEnvelope({
          wsse: destination,
          mappingTableIds,
          mappingTableClassId
        });

      const url = '/catalog';

      // Send POST request with SOAP envelope
      const response = await executeSoapRequest(destination, {
        method: "POST",
        url: url,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'SOAPAction': ''
        },
        data: xml
      });
      logSoapResponse('Catalog_MappingTableFind', response);

      // Parse the response xml to json format
      const parsedResponse = parseMappingTableFindResponse(response?.data);
      // console.log(parsedResponse, "Parsed Response");
      
      return parsedResponse;
    } catch(err) {
      logSoapError(err);
      if (isTimeoutError(err)) {
        req.reject(504, TIMEOUT_MESSAGE);
      }
      const faultString = getSoapFaultString(err);
      const message = faultString || err.message || 'Internal Server Error';
      console.log(message, "MappingTable Request Error");
      const statusCode = err?.status || err?.statusCode || 500;
      req.reject(statusCode, message);
    }
  });

  // Handle READ operation for MappingTable entity (Test)
  srv.on('READ', 'Catalog_MappingTableFind_Test', async (req) => {
    try {
      const destinationName = process.env.DESTINATION;
      // Get the on-premise soap destination details
      const destination = await getDestination(destinationName);

      // Extract parameters from query or request data
      const mappingTableIds = req.query?.mappingTableIds || req.data?.mappingTableIds || [];
      const mappingTableClassId = req.query?.mappingTableClassId || req.data?.mappingTableClassId || [];
      
      let xml;
       xml = buildMappingTableEnvelope({
          wsse: destination,
          mappingTableIds,
          mappingTableClassId
        });

      const url = '/catalog';

      // Send POST request with SOAP envelope
      const response = await executeSoapRequest(destination, {
        method: "POST",
        url: url,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'SOAPAction': ''
        },
        data: xml
      });
      logSoapResponse('Catalog_MappingTableFind_Test', response);

      // Parse the response xml to json format
      const parsedResponse = parseMappingTableFindResponseTest(response?.data);
      // console.log(parsedResponse, "Parsed Response");
      
      return parsedResponse;
    } catch(err) {
      logSoapError(err);
      if (isTimeoutError(err)) {
        req.reject(504, TIMEOUT_MESSAGE);
      }
      const faultString = getSoapFaultString(err);
      const message = faultString || err.message || 'Internal Server Error';
      console.log(message, "MappingTable Request Error");
      req.error({'message': message});
    }
  });

  // Handle READ operation for SMTM_MappingTableFind entity
  srv.on('READ', 'SMTM_MappingTableFind', async (req) => {
    try {
      const destinationName = process.env.DESTINATION;
      // Get the on-premise soap destination details
      const destination = await getDestination(destinationName);

      // Extract parameters from query or request data
      const mappingTableIds = req.query?.mappingTableIds || req.data?.mappingTableIds || [];
      const mappingTableClassId = req.query?.mappingTableClassId || req.data?.mappingTableClassId || [];
      const subscriberAccountIds = req.query?.subscriberAccountIds || req.data?.subscriberAccountIds || [];
      
      // Normalize arrays
      const ids = Array.isArray(mappingTableIds) 
        ? mappingTableIds.filter(Boolean)
        : (mappingTableIds ? [mappingTableIds].filter(Boolean) : []);
      
      const classIds = Array.isArray(mappingTableClassId) 
        ? mappingTableClassId.filter(Boolean)
        : (mappingTableClassId ? [mappingTableClassId].filter(Boolean) : []);
      
      const subscriberIds = Array.isArray(subscriberAccountIds) 
        ? subscriberAccountIds.filter(Boolean)
        : (subscriberAccountIds ? [subscriberAccountIds].filter(Boolean) : []);
      
      let xml;
      xml = buildSMTMMappingTableEnvelope({
        wsse: destination,
        mappingTableIds: ids,
        mappingTableClassId: classIds,
        subscriberAccountIds: subscriberIds
      });

      const url = '/subscriberMappingTableManagement';

      // Send POST request with SOAP envelope
      const response = await executeSoapRequest(destination, {
        method: "POST",
        url: url,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'SOAPAction': ''
        },
        data: xml
      });
      logSoapResponse('SMTM_MappingTableFind', response);

      // Parse the response xml to json format
      const parsedResponse = parseSMTMMappingTableFindResponse(response?.data);
      
      return parsedResponse;
    } catch(err) {
      logSoapError(err);
      if (isTimeoutError(err)) {
        req.reject(504, TIMEOUT_MESSAGE);
      }
      const faultString = getSoapFaultString(err);
      const message = faultString || err.message || 'Internal Server Error';
      console.log(message, "SMTM MappingTable Request Error");
      const statusCode = err?.status || err?.statusCode || 500;
      req.reject(statusCode, message);
    }
  });

    // Handle READ operation for CustomerDataExportImport entity
    srv.on('READ', 'CDEICustomerDataExport', async (req) => {
      try {
        const destinationName = process.env.DESTINATION;
        // Get the on-premise soap destination details
        const destination = await getDestination(destinationName);
  
        console.log(req?.query?.SELECT?.where, '[QUERY]');
        console.log('whereClause type:', typeof req?.query?.SELECT?.where, 'isArray:', Array.isArray(req?.query?.SELECT?.where), 'has xpr:', !!req?.query?.SELECT?.where?.xpr);
  
        // Extract parameters from query or request data
        let subscriberAccountId = req.query?.subscriberAccountId || req.data?.subscriberAccountId;
        let rootChargingContractId = req.query?.chargingContractId || req.data?.chargingContractId;
        
        // Extract from OData $filter (req.query.SELECT.where or req.query.where)
        const whereClause = req.query?.SELECT?.where || req.query?.where;
        
        // Log the structure for debugging
        if (whereClause) {
          console.log('whereClause structure:', JSON.stringify(whereClause, null, 2));
        }
        
        // Helper function to extract filter values from CQN where clause
        // Handles multiple formats from DataSphere:
        // 1. Array with xpr object: [ { xpr: [ { ref: [...] }, '=', { val: '...' } ] } ]
        // 2. Direct xpr object: { xpr: [ { ref: [...] }, '=', { val: '...' } ] }
        // 3. Direct array: [ { ref: [...] }, '=', { val: '...' } ]
        const extractFilterValue = (clause, fieldName) => {
          if (!clause) return undefined;
          
          // Handle array format: [ { xpr: [...] } ] or [ { ref: [...] }, '=', { val: '...' } ]
          if (Array.isArray(clause)) {
            // Check if array contains objects with xpr property
            for (const item of clause) {
              if (item && typeof item === 'object' && item.xpr && Array.isArray(item.xpr)) {
                const result = extractFilterValue(item.xpr, fieldName);
                if (result !== undefined) return result;
              }
              else if (item && typeof item === 'object' && item.ref && Array.isArray(item.ref)) {
                const result = extractFilterValue(item.ref, fieldName);
                if (result !== undefined) return result;
              }
            }
            
            // Handle direct array format: [ { ref: [ 'fieldName' ] }, '=', { val: 'value' } ]
            if (clause.length === 3) {
              const fieldRef = clause[0];
              const operator = clause[1];
              const valueObj = clause[2];
              
              if (fieldRef && fieldRef.ref && Array.isArray(fieldRef.ref) && fieldRef.ref[0] === fieldName) {
                if ((operator === '=' || operator === 'eq' || operator === 'Equal to') && valueObj && valueObj.val !== undefined) {
                  return valueObj.val;
                }
              }
            }
            
            // Handle nested conditions with 'and' or 'or'
            if (clause.length === 3 && (clause[1] === 'and' || clause[1] === 'or')) {
              // Recursively check left and right sides
              const leftValue = extractFilterValue(clause[0], fieldName);
              const rightValue = extractFilterValue(clause[2], fieldName);
              return leftValue || rightValue;
            }
            
            return undefined;
          }
          
          // Handle xpr (expression) format: { xpr: [ { ref: [ 'fieldName' ] }, '=', { val: 'value' } ] }
          if (clause.xpr && Array.isArray(clause.xpr)) {
            return extractFilterValue(clause.xpr, fieldName);
          }
          
          return undefined;
        };
        
        if (whereClause) {
          const extractedSubscriberAccountId = extractFilterValue(whereClause, 'subscriberAccountId');
          const extractedChargingContractId = extractFilterValue(whereClause, 'chargingContractId');
          
          console.log(extractedSubscriberAccountId, extractedChargingContractId, '[EXTRACTED]');
          
          if (extractedSubscriberAccountId) {
            subscriberAccountId = extractedSubscriberAccountId;
          }
          
          if (extractedChargingContractId) {
            rootChargingContractId = extractedChargingContractId;
          }
        }
        
        // Construct the soap envelope for "customerDataExportImport"
        const xml = buildCustomerDataExportImportEnvelope({
          wsse: destination,
          subscriberAccountId: subscriberAccountId,
          rootChargingContractId: rootChargingContractId,
        });
  
        const url = '/customerDataExportImport';
  
        // Send POST request with SOAP envelope
        const response = await executeSoapRequest(destination, {
          method: "POST",
          url: url,
          headers: {
            'Content-Type': 'text/xml; charset=utf-8',
            'SOAPAction': ''
          },
          data: xml
        });
        logSoapResponse('CDEICustomerDataExport', response);
  
        // Parse the response xml to json format
        const parsedResponse = parseCustomerDataExportResponse(response?.data);
        
        return parsedResponse;
      } catch(err) {
        logSoapError(err);
        if (isTimeoutError(err)) {
          req.reject(504, TIMEOUT_MESSAGE);
        }
        const faultString = getSoapFaultString(err);
        const message = faultString || err?.message || 'Internal Server Error';
        console.log(message, "CustomerDataExportImport Request Error");
      const statusCode = err?.status || err?.statusCode || 500;
        req.reject(statusCode, message);
      }
    });
});
