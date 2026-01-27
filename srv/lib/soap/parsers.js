const { XMLParser } = require('fast-xml-parser');
const { DOMParser } = require('@xmldom/xmldom');

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  parseTagValue: true,
  trimValues: true
});

function toDateString(value) {
  if (!value) return undefined;
  const dt = value instanceof Date ? value : new Date(value);
  if (isNaN(dt.getTime())) return undefined;
  return dt.toISOString().slice(0, 10);
}

function unwrapEnvelope(obj) {
  const env = obj.Envelope || obj.envelope;
  const body = env?.Body || env?.body;
  if (!body) throw new Error('Invalid SOAP response: Body not found.');
  const keys = Object.keys(body).filter(k => k !== '@_');
  if (!keys.length) return {};
  return body[keys[0]];
}

function asArray(x) {
  if (x === undefined || x === null) return [];
  return Array.isArray(x) ? x : [x];
}

function parseContractFindResponse(xml) {
  // Parse XML to JSON
  const obj = parser.parse(xml);
  // Unwrap the content from the envelope
  const responseJson = unwrapEnvelope(obj);
  console.log(responseJson, '[RESPONSE JSON]');

  if(responseJson?.status === 'error' || responseJson?.faultstring) throw {message: responseJson?.faultstring, status: 400};

  // Handle array response or single object response
  const responseArray = Array.isArray(responseJson) ? responseJson : (responseJson ? [responseJson] : []);
  const contracts = [];

  for (const responseItem of responseArray) {
    // Extract chargingContract array from response
    const chargingContracts = asArray(responseItem.chargingContract || responseItem.chargingContracts || []);

    for (const contract of chargingContracts) {
      const contractId = contract.id ? String(contract.id) : undefined;
      const subscriberAccountId = contract.subscriberAccountId ? String(contract.subscriberAccountId) : undefined;
      
      const item = contract.chargingContractItem || {};
      const chargePlanClassId = item.chargePlanClassId ? String(item.chargePlanClassId) : undefined;
      const chargePlanId = item.id ? String(item.id) : undefined;
      const externalId = item.externalId ? String(item.externalId) : undefined;

      const period = item.period || {};
      
      // Parse dates as YYYY-MM-DD strings
      const periodStart = toDateString(period.start);
      const periodEnd = toDateString(period.end);

      // Extract SAP_BILL_CYCLE_DATE from parameters
      let sapBillCycleDate = undefined;
      let mappingTableParamName = undefined;
      let mappingTableId = undefined;

      const parameters = asArray(period.parameter || period.parameters || []);
      for (const param of parameters) {
        const paramName = param.name ? String(param.name) : '';
        if (paramName === 'SAP_BILL_CYCLE_DATE' && param.date) {
          sapBillCycleDate = toDateString(param.date);
        } else if (paramName.startsWith('MT_') && param.string) {
          // Take the first mapping table parameter found
          if (!mappingTableParamName) {
            mappingTableParamName = paramName;
            mappingTableId = String(param.string);
          }
        }
      }

      // Extract userTechnicalIdentifier (take first one if multiple)
      let userTechName = undefined;
      let userServiceId = undefined;
      const userTechIdentifiers = asArray(period.userTechnicalIdentifier || period.userTechnicalIdentifiers || []);
      if (userTechIdentifiers.length > 0) {
        const firstUserTech = userTechIdentifiers[0];
        userTechName = firstUserTech.name ? String(firstUserTech.name) : undefined;
        userServiceId = firstUserTech.userServiceId ? String(firstUserTech.userServiceId) : undefined;
      }

      // Extract accountAssignment
      const accountAssignment = period.accountAssignment || {};
      const accountAssignmentName = accountAssignment.name ? String(accountAssignment.name) : undefined;
      const accountId = accountAssignment.accountId ? String(accountAssignment.accountId) : undefined;
      const accountType = accountAssignment.type ? String(accountAssignment.type) : undefined;

      contracts.push({
        contractId,
        subscriberAccountId,
        chargePlanClassId,
        chargePlanId,
        externalId,
        periodStart,
        periodEnd,
        sapBillCycleDate,
        mappingTableParamName,
        mappingTableId,
        userTechName,
        userServiceId,
        accountAssignmentName,
        accountId,
        accountType
      });
    }
  }

  return contracts;
}

function parseMappingTableFindResponse(xml) {
  // Parse XML to JSON
  const obj = parser.parse(xml);
  // Unwrap the content from the envelope
  const responseJson = unwrapEnvelope(obj);
  console.log(responseJson, '[RESPONSE JSON]');

  if(responseJson?.status === 'error') throw {message: responseJson?.message, status: 400};

  const mappingTables = [];

  // Handle array response or single object response
  const responseArray = Array.isArray(responseJson) ? responseJson : (responseJson ? [responseJson] : []);

  for (const responseItem of responseArray) {
    // Extract mappingTable array from each response item
    const mappingTableArray = asArray(responseItem.mappingTable || responseItem.mappingTables || []);

    for (const table of mappingTableArray) {
      const mappingTableId = table.id ? String(table.id) : undefined;
      const mappingTableClassId = table.mappingTableClassId ? String(table.mappingTableClassId) : undefined;
      const owner = table.owner ? String(table.owner) : undefined;

      // Handle rows - can be single object or array
      const rows = asArray(table.row || table.rows || []);

      for (const row of rows) {
        const rowId = row.id !== undefined && row.id !== null ? String(row.id) : undefined;

        // Parse dates as YYYY-MM-DD strings
        const start = toDateString(row.start);
        const end = toDateString(row.end);

        // Extract column values
        let subscriberAccountId = undefined;
        let portfolioID = undefined;
        let lineNumber = undefined;
        let percentOfSubscription = undefined;
        let ntePrice = undefined;
        let priceGroup = undefined;
        let nteFee = undefined;
        let fixedFee = undefined;
        let proRationEndDate = undefined;
        let energyPrice = undefined;
        let energyCreditPrice = undefined;
        let capacityCreditPrice = undefined;
        let priceType = undefined;
        let lotNumber = undefined;
        let recPrice = undefined;
        let customerType = undefined;
        let lcoePrice = undefined;
        let priceEndDate = undefined;

        const columns = asArray(row.column || row.columns || []);
        for (const col of columns) {
          const colName = col.name ? String(col.name) : '';
          const colNameLower = colName.toLowerCase();
          
          // Extract value based on type (string, number, currency)
          const colValueRaw = col.string !== undefined ? col.string : 
                        (col.number !== undefined ? col.number : 
                        (col.currency !== undefined ? col.currency : col.value));
          if (colName === 'PortfolioID' || colNameLower === 'portfolioid' || colNameLower === 'portfolio_id') {
            portfolioID = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
          } else if (colName === 'LineNumber' || colNameLower === 'linenumber' || colNameLower === 'line_number') {
            lineNumber = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
          } else if (colName === 'PercentOfSubscription' || colNameLower === 'percentofsubscription' || colNameLower === 'percent_of_subscription') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedPercent = parseFloat(colValueRaw);
              percentOfSubscription = isNaN(parsedPercent) ? undefined : parsedPercent;
            }
          } else if (colName === 'NTEPrice' || colNameLower === 'nteprice' || colNameLower === 'nte_price') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedNte = parseFloat(colValueRaw);
              ntePrice = isNaN(parsedNte) ? undefined : parsedNte;
            }
          } else if (colName === 'PriceGroup' || colNameLower === 'pricegroup' || colNameLower === 'price_group') {
            priceGroup = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
          } else if (colName === 'NTEFee' || colNameLower === 'ntefee' || colNameLower === 'nte_fee') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedNteFee = parseFloat(colValueRaw);
              nteFee = isNaN(parsedNteFee) ? undefined : parsedNteFee;
            }
          } else if (colName === 'FixedFee' || colNameLower === 'fixedfee' || colNameLower === 'fixed_fee') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedFixedFee = parseFloat(colValueRaw);
              fixedFee = isNaN(parsedFixedFee) ? undefined : parsedFixedFee;
            }
          } else if (colName === 'ProRationEndDate' || colNameLower === 'prorationenddate' || colNameLower === 'pro_ration_end_date') {
            proRationEndDate = toDateString(colValueRaw);
          } else if (colName === 'SubscriberAccountId' || colName === 'Subscriber Account Id' || colNameLower === 'subscriberaccountid' || colNameLower === 'subscriber_account_id') {
            subscriberAccountId = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
          } else if (colName === 'EnergyPrice' || colName === 'Energy Price' || colNameLower === 'energyprice' || colNameLower === 'energy_price') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedEnergy = parseFloat(colValueRaw);
              energyPrice = isNaN(parsedEnergy) ? undefined : parsedEnergy;
            }
          } else if (colName === 'EnergyCreditPrice' || colName === 'Energy Credit Price' || colNameLower === 'energycreditprice' || colNameLower === 'energy_credit_price') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedEnergyCredit = parseFloat(colValueRaw);
              energyCreditPrice = isNaN(parsedEnergyCredit) ? undefined : parsedEnergyCredit;
            }
          } else if (colName === 'CapacityCreditPrice' || colName === 'Capacity Credit Price' || colNameLower === 'capacitycreditprice' || colNameLower === 'capacity_credit_price') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedCapacityCredit = parseFloat(colValueRaw);
              capacityCreditPrice = isNaN(parsedCapacityCredit) ? undefined : parsedCapacityCredit;
            }
          } else if (colName === 'PriceType' || colNameLower === 'pricetype' || colNameLower === 'price_type') {
            priceType = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
          } else if (colName === 'LotNumber' || colNameLower === 'lotnumber' || colNameLower === 'lot_number') {
            lotNumber = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
          } else if (colName === 'RECPrice' || colNameLower === 'recprice' || colNameLower === 'rec_price') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedRecPrice = parseFloat(colValueRaw);
              recPrice = isNaN(parsedRecPrice) ? undefined : parsedRecPrice;
            }
          } else if (colName === 'CustomerType' || colNameLower === 'customertype' || colNameLower === 'customer_type') {
            customerType = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
          } else if (colName === 'LCOEPrice' || colNameLower === 'lcoeprice' || colNameLower === 'lcoe_price') {
            if (colValueRaw !== undefined && colValueRaw !== null) {
              const parsedLcoePrice = parseFloat(colValueRaw);
              lcoePrice = isNaN(parsedLcoePrice) ? undefined : parsedLcoePrice;
            }
          } else if (colName === 'PriceEndDate' || colNameLower === 'priceenddate' || colNameLower === 'price_end_date') {
            priceEndDate = toDateString(colValueRaw);
          }
        }

        mappingTables.push({
          mappingTableId,
          mappingTableClassId,
          owner,
          subscriberAccountId,
          rowId,
          start,
          end,
          portfolioID,
          lineNumber,
          percentOfSubscription,
          ntePrice,
          priceGroup,
          nteFee,
          fixedFee,
          proRationEndDate,
          energyPrice,
          energyCreditPrice,
          capacityCreditPrice,
          priceType,
          lotNumber,
          recPrice,
          customerType,
          lcoePrice,
          priceEndDate
        });
      }
    }
  }

  return mappingTables;
}

function pickFirst(obj, keys) {
  if (!obj) return undefined;
  for (const k of keys) {
    if (obj[k] !== undefined) return obj[k];
  }
  return undefined;
}

function findAll(node, key) {
  const out = [];
  (function walk(n) {
    if (!n || typeof n !== 'object') return;
    for (const [k, v] of Object.entries(n)) {
      if (k === key) {
        if (Array.isArray(v)) out.push(...v);
        else out.push(v);
      } else if (typeof v === 'object') walk(v);
    }
  })(node);
  return out;
}
function parseCustomerDataExportResponse(xml) {
  // Parse XML to JSON
  const obj = parser.parse(xml);
  
  // Unwrap the content from the envelope
  const responseJson = unwrapEnvelope(obj);

  console.log(responseJson, '[RESPONSE JSON]');

  if(responseJson?.status === 'error') throw {message: responseJson?.message, status: 400};

  const toDate = (value) => toDateString(value);

  const getParameterValue = (parameters, targetName, valueKey) => {
    const params = asArray(parameters || []);
    for (const param of params) {
      const name = param?.name ? String(param.name) : '';
      if (name === targetName) {
        const raw = param[valueKey];
        if (raw !== undefined && raw !== null) return raw;
      }
    }
    return undefined;
  };

  const getAllParameters = (parameters, targetName, valueKey) => {
    const params = asArray(parameters || []);
    const values = [];
    for (const param of params) {
      const name = param?.name ? String(param.name) : '';
      if (name === targetName) {
        const raw = param[valueKey];
        if (raw !== undefined && raw !== null) values.push(raw);
      }
    }
    return values;
  };

  const results = [];

  const responseArray = Array.isArray(responseJson) ? responseJson : (responseJson ? [responseJson] : []);

  for (const responseItem of responseArray) {
    const customerData = responseItem?.customerData;
    if (!customerData) continue;

    const subscriberAccount = customerData.subscriberAccount || {};
    const subscriberAccountId = subscriberAccount?.id !== undefined ? String(subscriberAccount.id) : undefined;
    const subscriberId = subscriberAccount?.subscriberId !== undefined ? String(subscriberAccount.subscriberId) : undefined;
    const noTax = subscriberAccount?.noTax !== undefined ? String(subscriberAccount.noTax) : undefined;

    const externalAccount = customerData.externalAccount || {};
    const externalAccountId = externalAccount?.id !== undefined ? String(externalAccount.id) : undefined;

    const mappingTables = asArray(customerData.mappingTable || []);
    const mappingRows = [];
    for (const table of mappingTables) {
      const mappingTableId = table?.id !== undefined ? String(table.id) : undefined;
      const mappingTableClassId = table?.mappingTableClassId !== undefined ? String(table.mappingTableClassId) : undefined;
      const rows = asArray(table?.row || []);
      if (rows.length === 0) {
        mappingRows.push({
          mappingTableId,
          mappingTableClassId,
          rowId: undefined,
          start: undefined,
          end: undefined,
          portfolioID: undefined,
          lineNumber: undefined,
          percentOfSubscription: undefined,
          ntePrice: undefined
        });
        continue;
      }
      for (const row of rows) {
        const rowId = row?.id !== undefined && row?.id !== null ? String(row.id) : undefined;
        const start = toDate(row?.start);
        const end = toDate(row?.end);

        let portfolioID = undefined;
        let lineNumber = undefined;
        let percentOfSubscription = undefined;
        let ntePrice = undefined;

        const columns = asArray(row?.column || []);
        for (const col of columns) {
          const colName = col?.name ? String(col.name) : '';
          const colNameLower = colName.toLowerCase();
          const colValue = col?.string !== undefined ? col.string
            : (col?.number !== undefined ? col.number
            : (col?.currency !== undefined ? col.currency : col?.value));

          if (colName === 'PortfolioID' || colNameLower === 'portfolioid' || colNameLower === 'portfolio_id') {
            portfolioID = colValue !== undefined && colValue !== null ? String(colValue) : undefined;
          } else if (colName === 'LineNumber' || colNameLower === 'linenumber' || colNameLower === 'line_number') {
            lineNumber = colValue !== undefined && colValue !== null ? String(colValue) : undefined;
          } else if (colName === 'PercentOfSubscription' || colNameLower === 'percentofsubscription' || colNameLower === 'percent_of_subscription') {
            if (colValue !== undefined && colValue !== null) {
              const parsedPercent = parseFloat(colValue);
              percentOfSubscription = isNaN(parsedPercent) ? undefined : parsedPercent;
            }
          } else if (colName === 'NTEPrice' || colNameLower === 'nteprice' || colNameLower === 'nte_price') {
            if (colValue !== undefined && colValue !== null) {
              const parsedNte = parseFloat(colValue);
              ntePrice = isNaN(parsedNte) ? undefined : parsedNte;
            }
          }
        }

        mappingRows.push({
          mappingTableId,
          mappingTableClassId,
          rowId,
          start,
          end,
          portfolioID,
          lineNumber,
          percentOfSubscription,
          ntePrice
        });
      }
    }

    const chargingContracts = asArray(customerData.chargingContract || []);
    if (chargingContracts.length === 0) {
      results.push({
        subscriberAccountId,
        subscriberId,
        noTax,
        externalAccountId,
        chargingContractId: undefined,
        chargingContractRevisionDate: undefined,
        chargePlanClassId: undefined,
        chargePlanId: undefined,
        externalId: undefined,
        chargingContractRevisionEndDate: undefined,
        sapBillCycleDate: undefined,
        priceKey: undefined,
        priceTableId: undefined,
        accountAssignmentName: undefined,
        accountId: undefined,
        chargingContractItemId: undefined,
        chargeActivationId: undefined,
        lastActivationDate: undefined,
        mappingTableId: mappingRows[0]?.mappingTableId,
        mappingTableClassId: mappingRows[0]?.mappingTableClassId,
        rowId: mappingRows[0]?.rowId,
        start: mappingRows[0]?.start,
        end: mappingRows[0]?.end,
        portfolioID: mappingRows[0]?.portfolioID,
        lineNumber: mappingRows[0]?.lineNumber,
        percentOfSubscription: mappingRows[0]?.percentOfSubscription,
        ntePrice: mappingRows[0]?.ntePrice,
        userTechName: undefined,
        userServiceId: undefined,
        allowanceId: undefined,
        allowancePlanId: undefined
      });
      continue;
    }

    for (const contract of chargingContracts) {
      const chargingContractId = contract?.chargingContractId !== undefined ? String(contract.chargingContractId) : undefined;

      const revisions = asArray(contract?.revision || []);
      const revisionEntries = [];
      if (revisions.length === 0) {
        revisionEntries.push({
          chargingContractRevisionDate: undefined,
          chargePlanClassId: undefined,
          chargePlanId: undefined,
          externalId: undefined,
          chargingContractRevisionEndDate: undefined,
          sapBillCycleDate: undefined,
          priceKey: undefined,
          priceTableId: undefined,
          accountAssignmentName: undefined,
          accountId: undefined,
          userTechName: undefined,
          userServiceId: undefined
        });
      } else {
        for (const rev of revisions) {
          const revisionDate = toDate(rev?.date);
          const revData = rev?.chargingContractRevision || {};
          const itemRevision = revData?.chargingContractItemRevision || {};
          const parameters = itemRevision?.parameter || [];

          const sapBillCycleRaw = getParameterValue(parameters, 'SAP_BILL_CYCLE_DATE', 'date');
          const sapBillCycleDate = toDate(sapBillCycleRaw);
          const priceKey = getParameterValue(parameters, 'PRICE_KEY', 'string');
          const priceTableId = getParameterValue(parameters, 'PRICE_TABLE_ID', 'string');

          let userTechName = undefined;
          let userServiceId = undefined;
          const userTech = itemRevision?.userTechnicalIdentifier;
          if (userTech) {
            if (Array.isArray(userTech)) {
              if (userTech[0]) {
                userTechName = userTech[0]?.name !== undefined ? String(userTech[0].name) : undefined;
                userServiceId = userTech[0]?.userServiceId !== undefined ? String(userTech[0].userServiceId) : undefined;
              }
            } else {
              userTechName = userTech?.name !== undefined ? String(userTech.name) : undefined;
              userServiceId = userTech?.userServiceId !== undefined ? String(userTech.userServiceId) : undefined;
            }
          }

          const accountAssignment = itemRevision?.accountAssignment || {};
          const accountAssignmentName = accountAssignment?.name !== undefined ? String(accountAssignment.name) : undefined;
          const accountId = accountAssignment?.accountId !== undefined ? String(accountAssignment.accountId) : undefined;

          revisionEntries.push({
          chargingContractRevisionDate: revisionDate,
          chargePlanClassId: itemRevision?.chargePlanClassId !== undefined ? String(itemRevision.chargePlanClassId) : undefined,
          chargePlanId: itemRevision?.id !== undefined ? String(itemRevision.id) : undefined,
          externalId: itemRevision?.externalId !== undefined ? String(itemRevision.externalId) : undefined,
          chargingContractRevisionEndDate: toDate(itemRevision?.end),
            sapBillCycleDate,
            priceKey: priceKey !== undefined && priceKey !== null ? String(priceKey) : undefined,
            priceTableId: priceTableId !== undefined && priceTableId !== null ? String(priceTableId) : undefined,
            accountAssignmentName,
            accountId,
            userTechName,
            userServiceId
          });
        }
      }

      const stateItems = [];
      const contractState = contract?.contractState || {};
      const itemStates = asArray(contractState?.chargingContractItemState || []);
      if (itemStates.length === 0) {
        stateItems.push({
          chargingContractItemId: undefined,
          chargeActivationId: undefined,
          lastActivationDate: undefined
        });
      } else {
        for (const itemState of itemStates) {
          const chargingContractItemId = itemState?.chargingContractItemId !== undefined ? String(itemState.chargingContractItemId) : undefined;
          const activations = asArray(itemState?.chargeActivationState || []);
          if (activations.length === 0) {
            stateItems.push({
              chargingContractItemId,
              chargeActivationId: undefined,
              lastActivationDate: undefined
            });
            continue;
          }
          for (const activation of activations) {
            const chargeActivationId = activation?.chargeActivationId !== undefined ? String(activation.chargeActivationId) : undefined;
            const activeDate = toDate(activation?.active?.lastActivationDate);
            const suspendedDate = toDate(activation?.suspended?.lastActivationDate);
            const lastActivationDate = activeDate || suspendedDate || toDate(activation?.neverActivated);
            stateItems.push({
              chargingContractItemId,
              chargeActivationId,
              lastActivationDate
            });
          }
        }
      }

      const allowances = asArray(contract?.allowance || []);
      const allowanceEntries = [];
      if (allowances.length === 0) {
        allowanceEntries.push({
          allowanceId: undefined,
          allowancePlanId: undefined
        });
      } else {
        for (const allowance of allowances) {
          allowanceEntries.push({
            allowanceId: allowance?.id !== undefined ? String(allowance.id) : undefined,
            allowancePlanId: allowance?.allowancePlanId !== undefined ? String(allowance.allowancePlanId) : undefined
          });
        }
      }

      const rowEntries = mappingRows.length > 0 ? mappingRows : [{
        mappingTableId: undefined,
        mappingTableClassId: undefined,
        rowId: undefined,
        start: undefined,
        end: undefined,
        portfolioID: undefined,
        lineNumber: undefined,
        percentOfSubscription: undefined,
        ntePrice: undefined
      }];

      for (const revision of revisionEntries) {
        for (const stateItem of stateItems) {
          for (const allowance of allowanceEntries) {
            for (const mapRow of rowEntries) {
              results.push({
                subscriberAccountId,
                subscriberId,
                noTax,
                externalAccountId,
                chargingContractId,
                chargingContractRevisionDate: revision.chargingContractRevisionDate,
                chargePlanClassId: revision.chargePlanClassId,
                chargePlanId: revision.chargePlanId,
                externalId: revision.externalId,
                chargingContractRevisionEndDate: revision.chargingContractRevisionEndDate,
                sapBillCycleDate: revision.sapBillCycleDate,
                priceKey: revision.priceKey,
                priceTableId: revision.priceTableId,
                accountAssignmentName: revision.accountAssignmentName,
                accountId: revision.accountId,
                chargingContractItemId: stateItem.chargingContractItemId,
                chargeActivationId: stateItem.chargeActivationId,
                lastActivationDate: stateItem.lastActivationDate,
                mappingTableId: mapRow.mappingTableId,
                mappingTableClassId: mapRow.mappingTableClassId,
                rowId: mapRow.rowId,
                start: mapRow.start,
                end: mapRow.end,
                portfolioID: mapRow.portfolioID,
                lineNumber: mapRow.lineNumber,
                percentOfSubscription: mapRow.percentOfSubscription,
                ntePrice: mapRow.ntePrice,
                userTechName: revision.userTechName,
                userServiceId: revision.userServiceId,
                allowanceId: allowance.allowanceId,
                allowancePlanId: allowance.allowancePlanId
              });
            }
          }
        }
      }
    }
  }

  return results;
}

function parseSMTMMappingTableFindResponse(xml) {
  // Parse XML to JSON
  const obj = parser.parse(xml);
  // Unwrap the content from the envelope
  const responseJson = unwrapEnvelope(obj);
  console.log(responseJson, '[RESPONSE JSON]');

  if(responseJson?.status === 'error') throw {message: responseJson?.message, status: 400};

  const mappingTables = [];

  // Handle array response or single object response
  const responseArray = Array.isArray(responseJson) ? responseJson : (responseJson ? [responseJson] : []);

  for (const responseItem of responseArray) {
    // Extract mappingTable array from each response item
    const mappingTableArray = asArray(responseItem.mappingTable || responseItem.mappingTables || []);

    for (const table of mappingTableArray) {
      const mappingTableId = table.id ? String(table.id) : undefined;
      const mappingTableClassId = table.mappingTableClassId ? String(table.mappingTableClassId) : undefined;
      const subscriberAccountId = table.subscriberAccountId ? String(table.subscriberAccountId) : undefined;

      // Handle rows - can be single object or array
      const rows = asArray(table.row || table.rows || []);

      if (rows.length > 0) {
        // If there are rows, create an entry for each row
        for (const row of rows) {
          const rowId = row.id !== undefined && row.id !== null ? String(row.id) : undefined;

          // Parse dates as YYYY-MM-DD strings
          const start = toDateString(row.start);
          const end = toDateString(row.end);

          // Extract column values
          let portfolioID = undefined;
          let lineNumber = undefined;
          let percentOfSubscription = undefined;
          let ntePrice = undefined;
          let priceGroup = undefined;
          let nteFee = undefined;
          let fixedFee = undefined;
          let proRationEndDate = undefined;

          const columns = asArray(row.column || row.columns || []);
          for (const col of columns) {
            const colName = col.name ? String(col.name) : '';
            const colNameLower = colName.toLowerCase();
            
            // Extract value based on type (string, number, currency)
            const colValueRaw = col.string !== undefined ? col.string : 
                          (col.number !== undefined ? col.number : 
                          (col.currency !== undefined ? col.currency : col.value));
            
            if (colName === 'PortfolioID' || colName === 'Portfolio ID' || colNameLower === 'portfolioid' || colNameLower === 'portfolio_id') {
              portfolioID = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
            } else if (colName === 'LineNumber' || colNameLower === 'linenumber' || colNameLower === 'line_number') {
              lineNumber = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
            } else if (colName === 'PercentOfSubscription' || colNameLower === 'percentofsubscription' || colNameLower === 'percent_of_subscription') {
              if (colValueRaw !== undefined && colValueRaw !== null) {
                const parsedPercent = parseFloat(colValueRaw);
                percentOfSubscription = isNaN(parsedPercent) ? undefined : parsedPercent;
              }
            } else if (colName === 'NTEPrice' || colNameLower === 'nteprice' || colNameLower === 'nte_price') {
              if (colValueRaw !== undefined && colValueRaw !== null) {
                const parsedNte = parseFloat(colValueRaw);
                ntePrice = isNaN(parsedNte) ? undefined : parsedNte;
              }
            } else if (colName === 'PriceGroup' || colNameLower === 'pricegroup' || colNameLower === 'price_group') {
              priceGroup = colValueRaw !== undefined && colValueRaw !== null ? String(colValueRaw) : undefined;
            } else if (colName === 'NTEFee' || colNameLower === 'ntefee' || colNameLower === 'nte_fee') {
              if (colValueRaw !== undefined && colValueRaw !== null) {
                const parsedNteFee = parseFloat(colValueRaw);
                nteFee = isNaN(parsedNteFee) ? undefined : parsedNteFee;
              }
            } else if (colName === 'FixedFee' || colNameLower === 'fixedfee' || colNameLower === 'fixed_fee') {
              if (colValueRaw !== undefined && colValueRaw !== null) {
                const parsedFixedFee = parseFloat(colValueRaw);
                fixedFee = isNaN(parsedFixedFee) ? undefined : parsedFixedFee;
              }
            } else if (colName === 'ProRationEndDate' || colNameLower === 'prorationenddate' || colNameLower === 'pro_ration_end_date') {
              proRationEndDate = toDateString(colValueRaw);
            }
          }

          mappingTables.push({
            mappingTableId,
            mappingTableClassId,
            subscriberAccountId,
            rowId,
            start,
            end,
            portfolioID,
            lineNumber,
            percentOfSubscription,
            ntePrice,
            priceGroup,
            nteFee,
            fixedFee,
            proRationEndDate
          });
        }
      } else {
        // If no rows, create a single entry with table-level data
        mappingTables.push({
          mappingTableId,
          mappingTableClassId,
          subscriberAccountId,
          rowId: undefined,
          start: undefined,
          end: undefined,
          portfolioID: undefined,
          lineNumber: undefined,
          percentOfSubscription: undefined,
          ntePrice: undefined,
          priceGroup: undefined,
          nteFee: undefined,
          fixedFee: undefined,
          proRationEndDate: undefined
        });
      }
    }
  }

  return mappingTables;
}

function parseMappingTableFindResponseTest(xml) {
  // Parse XML to JSON
  const obj = parser.parse(xml);
  // Unwrap the content from the envelope
  const responseJson = unwrapEnvelope(obj);
  console.log(responseJson, '[RESPONSE JSON]');

  if(responseJson?.status === 'error') throw {message: responseJson?.message, status: 400};

  return responseJson;
}

module.exports = { 
  parseContractFindResponse, 
  parseMappingTableFindResponse,
  parseCustomerDataExportResponse,
  parseSMTMMappingTableFindResponse,
  parseMappingTableFindResponseTest
};
