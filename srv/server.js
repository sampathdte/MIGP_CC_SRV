const cds = require('@sap/cds');
const { getDestination, executeHttpRequest } = require("@sap-cloud-sdk/core");
const { XMLParser } = require('fast-xml-parser');
const { buildChargingContractFindEnvelopeNoSecurity } = require('./lib/soap/envelopes');
const {getAccessToken, getDestinations} = require('./get-destinations');

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  parseTagValue: true,
  trimValues: true
});


cds.on('bootstrap', async (app) => {


  app.post("/chargingContractFind", async (req, res) => {
    try {
      console.log(req.body, "BODY");
      
      // Get parameters from request body
      const subscriberAccountIds = ["12", "3434"];
      const operationalStatus = 'active';
      
      // Validate required parameters
      if (!subscriberAccountIds || !Array.isArray(subscriberAccountIds) || subscriberAccountIds.length === 0) {
        return res.status(400).json({ 
          message: "subscriberAccountIds is required and must be a non-empty array" 
        });
      }
      
      // Build SOAP envelope without security (no WSSE)
      const xmlPayload = buildChargingContractFindEnvelopeNoSecurity({
        subscriberAccountIds: subscriberAccountIds,
        operationalStatus: operationalStatus
      });
      
      console.log('SOAP Envelope:', xmlPayload);
      
      const url = '/mockContractProvisioningSoapBinding';

      const destinationName = process.env.DESTINATION;
      const destination = await getDestination(destinationName);

      // Send POST request with SOAP envelope
      const response = await executeHttpRequest(destination, {
        method: "POST",
        url: url,
        headers: {
          'Content-Type': 'text/xml; charset=utf-8',
          'SOAPAction': 'chargingContractFind'
        },
        data: xmlPayload
      });
      
      console.log(response, "response");

      if (response?.status === 200 || response?.status === 201) {
        // Parse XML response to JSON
        const jsonResponse = xmlParser.parse(response?.data);
        
        res.json({ 
          message: "Request successful", 
          status: response.status,
          response: jsonResponse 
        });
      } else {
        res.status(response?.status || 500).json({ 
          message: "Request failed", 
          status: response?.status 
        });
      }

    } catch (err) {
      console.log(err);
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/destinations', async(req, res)=>{
   const token = await getAccessToken();
   const response = await getDestinations(token);
   return res.json(response);
  })

});