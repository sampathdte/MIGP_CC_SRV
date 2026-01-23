const { create } = require('xmlbuilder2');
const { buildWsseHeader } = require('./wsse');

function buildChargingContractFindEnvelope({ wsse, subscriberAccountIds, rootChargingContractId, minSubscriberAccountId, maxSubscriberAccountId }) {
  
  const root = create({ version: '1.0' })
    .ele('soapenv:Envelope', {
      'xmlns:soapenv': 'http://schemas.xmlsoap.org/soap/envelope/',
      'xmlns:sch': 'http://schema.provisioning.ws.highdeal.com/'
    });
  
  const header = root.ele('soapenv:Header');
  buildWsseHeader(header, wsse);
  
  const body = root.ele('soapenv:Body');
  const request = body.ele('sch:chargingContractFindRequest');
  const filter = request.ele('chargingContractSearchFilter');
  
  if(!subscriberAccountIds.length && !minSubscriberAccountId && !maxSubscriberAccountId && !rootChargingContractId) return root.end({ prettyPrint: true });

  if(rootChargingContractId){
    const rootChargingContractIdEl = filter.ele('rootChargingContractId');
    const enumEl = rootChargingContractIdEl.ele('enumeration');
    enumEl.ele('value').txt(String(rootChargingContractId)).up();
    return root.end({ prettyPrint: true });
  }
  
  const subscriberIdEl = filter.ele('subscriberAccountId');
  
  if(minSubscriberAccountId && maxSubscriberAccountId){
    const enumEl = subscriberIdEl.ele('enumeration');
    
    let i = Number(minSubscriberAccountId);
    while (i < Number(maxSubscriberAccountId)){
        console.log(i);
        enumEl.ele('value').txt(String(i)).up();
        i++;
    }
    // subscriberAccountIds.forEach(v => enumEl.ele('value').txt(String(v)).up());
  }else if(subscriberAccountIds[0].includes('*')){
    subscriberIdEl.ele('pattern').txt(String(subscriberAccountIds[0])).up();
  }else{
    const enumEl = subscriberIdEl.ele('enumeration');
    enumEl.ele('value').txt(String(subscriberAccountIds[0])).up();
  }

  return root.end({ prettyPrint: true });
}

function buildMappingTableEnvelope({ wsse, mappingTableIds, mappingTableClassId }) {
  const root = create({ version: '1.0' })
    .ele('soapenv:Envelope', {
      'xmlns:soapenv': 'http://schemas.xmlsoap.org/soap/envelope/',
      'xmlns:sch': 'http://schema.catalog.ws.highdeal.com/'
    });
  
  const header = root.ele('soapenv:Header');
  buildWsseHeader(header, wsse);
  
  const body = root.ele('soapenv:Body');
  const request = body.ele('sch:mappingTableFindRequest');
  const filter = request.ele('mappingTableSearchFilter');

  if(!mappingTableIds.length && !mappingTableClassId.length) return root.end({ prettyPrint: true });

  if(mappingTableIds.length){
    const mappingTableIdEl = filter.ele('id');
    const enumEl = mappingTableIdEl.ele('enumeration');

    mappingTableIds.forEach(id => enumEl.ele('value').txt(String(id)).up());
  }else if(mappingTableClassId.length){
    const mappingTableClassIdEl = filter.ele('mappingTableClassId');
    const enumEl = mappingTableClassIdEl.ele('enumeration');

    mappingTableClassId.forEach(id => enumEl.ele('value').txt(String(id)).up());
  }

  return root.end({ prettyPrint: true });
}

function buildMappingTableFindByClassEnvelope({ wsse, mappingTableClassId }) {
  const root = create({ version: '1.0' })
    .ele('soapenv:Envelope', {
      'xmlns:soapenv': 'http://schemas.xmlsoap.org/soap/envelope/',
      'xmlns:sch': 'http://schema.catalog.ws.highdeal.com/'
    });
  
  const header = root.ele('soapenv:Header');
  buildWsseHeader(header, wsse);
  
  const body = root.ele('soapenv:Body');
  const request = body.ele('sch:mappingTableFindRequest');
  const filter = request.ele('mappingTableSearchFilter');

  if(!mappingTableClassId.length) return root.end({ prettyPrint: true });

  const mappingTableClassIdEl = filter.ele('mappingTableClassId');
  const enumEl = mappingTableClassIdEl.ele('enumeration');

  mappingTableClassId.forEach(id => enumEl.ele('value').txt(String(id)).up());

  return root.end({ prettyPrint: true });
}

function buildCustomerDataExportEnvelope({ wsse, customerIds }) {
  const root = create({ version: '1.0' })
    .ele('soapenv:Envelope', {
      'xmlns:soapenv': 'http://schemas.xmlsoap.org/soap/envelope/',
      'xmlns:exp': 'http://schema.export.ws.highdeal.com/'
    });
  
  const header = root.ele('soapenv:Header');
  buildWsseHeader(header, wsse);
  
  const body = root.ele('soapenv:Body');
  const request = body.ele('exp:customerDataExportRequest');
  const filter = request.ele('customerSearchFilter');
  const customerIdEl = filter.ele('customerId');
  const enumEl = customerIdEl.ele('enumeration');

  customerIds.forEach(id => enumEl.ele('value').txt(String(id)).up());

  return root.end({ prettyPrint: true });
}

function buildCustomerDataExportImportEnvelope({ wsse, subscriberAccountId, rootChargingContractId }) {
  const root = create({ version: '1.0' })
    .ele('soapenv:Envelope', {
      'xmlns:soapenv': 'http://schemas.xmlsoap.org/soap/envelope/',
      'xmlns:sch': 'http://schema.customerdata.ws.highdeal.com/'
    });
  
  const header = root.ele('soapenv:Header');
  buildWsseHeader(header, wsse);
  
  const body = root.ele('soapenv:Body');
  const request = body.ele('sch:customerDataExportRequest');
  
  // Optional: subscriberAccountId (single value)
  if (subscriberAccountId) {
    request.ele('subscriberAccountId').txt(String(subscriberAccountId));
  }
  
  // Optional: rootChargingContractId (can be array with multiple values)
  if (rootChargingContractId) {
    request.ele('rootChargingContractId').txt(String(rootChargingContractId));
  }

  return root.end({ prettyPrint: true });
}

function buildChargingContractFindEnvelopeNoSecurity({ subscriberAccountIds, operationalStatus }) {
  const root = create({ version: '1.0' })
    .ele('soapenv:Envelope', {
      'xmlns:soapenv': 'http://schemas.xmlsoap.org/soap/envelope/',
      'xmlns:sch': 'http://schema.provisioning.ws.highdeal.com/'
    });
  
  const header = root.ele('soapenv:Header');
  
  const body = root.ele('soapenv:Body');
  const request = body.ele('sch:chargingContractFindRequest');
  const filter = request.ele('sch:chargingContractSearchFilter');
  
  if (subscriberAccountIds && subscriberAccountIds.length > 0) {
    const subscriberIdEl = filter.ele('sch:subscriberAccountId');
    const enumEl = subscriberIdEl.ele('sch:enumeration');
    subscriberAccountIds.forEach(v => enumEl.ele('sch:value').txt(String(v)).up());
  }
  
  if (operationalStatus) {
    filter.ele('sch:operationalStatus').txt(String(operationalStatus));
  }

  return root.end({ prettyPrint: true });
}

function buildSMTMMappingTableEnvelope({ wsse, mappingTableIds, mappingTableClassId, subscriberAccountIds }) {
  const root = create({ version: '1.0' })
    .ele('soapenv:Envelope', {
      'xmlns:soapenv': 'http://schemas.xmlsoap.org/soap/envelope/',
      'xmlns:sch': 'http://schema.subscribermappingtablemanagement.ws.highdeal.com/'
    });
  
  const header = root.ele('soapenv:Header');
  buildWsseHeader(header, wsse);
  
  const body = root.ele('soapenv:Body');
  const request = body.ele('sch:mappingTableFindRequest');
  const filter = request.ele('mappingTableSearchFilter');

  if (mappingTableIds && mappingTableIds.length > 0) {
    const mappingTableIdEl = filter.ele('id');
    const enumEl = mappingTableIdEl.ele('enumeration');
    mappingTableIds.forEach(id => enumEl.ele('value').txt(String(id)).up());
  } else if (mappingTableClassId && mappingTableClassId.length > 0) {
    const mappingTableClassIdEl = filter.ele('mappingTableClassId');
    const enumEl = mappingTableClassIdEl.ele('enumeration');
    mappingTableClassId.forEach(id => enumEl.ele('value').txt(String(id)).up());
  } else if (subscriberAccountIds && subscriberAccountIds.length > 0) {
    const subscriberAccountIdEl = filter.ele('subscriberAccountId');
    const enumEl = subscriberAccountIdEl.ele('enumeration');
    subscriberAccountIds.forEach(id => enumEl.ele('value').txt(String(id)).up());
  }

  return root.end({ prettyPrint: true });
}

module.exports = {
  buildChargingContractFindEnvelope,
  buildMappingTableEnvelope,
  buildMappingTableFindByClassEnvelope,
  buildCustomerDataExportEnvelope,
  buildCustomerDataExportImportEnvelope,
  buildChargingContractFindEnvelopeNoSecurity,
  buildSMTMMappingTableEnvelope
};
