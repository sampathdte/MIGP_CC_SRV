# CC Proxy Service - API Documentation

## Overview

The CC Proxy Service provides OData endpoints that act as a proxy to on-premise SOAP services. This service enables SAP DataSphere and other OData clients to consume SOAP-based data through standard OData protocol.

**Base URL**: `/cc`  
**Protocol**: OData v4  
**Authentication**: No Authentication
**Deployment**: SAP BTP

---

## Table of Contents

1. [CP_ChargingContractFind](#cp_chargingcontractfind) // Cotract Provisioning
2. [Catalog_MappingTableFind](#catalog_mappingtablefind) // Catalog
3. [Catalog_MappingTableFind_Test](#catalog_mappingtablefind_test) // Catalog (Test)
4. [SMTM_MappingTableFind](#smtm_mappingtablefind) // Subscriber Mapping Table Management
5. [CDEICustomerDataExport](#cdeicustomerdataexport) // Customer Data Export Import

---

## CP_ChargingContractFind

### Endpoint
```
GET /cc/CP_ChargingContractFind
```

### Description
Retrieves charging contract information based on subscriber account IDs and optional operational status filter.

### Response Structure
```json
{
  "value": [
    {
      "contractId": "3500000041",
      "subscriberAccountId": "1100802149",
      "chargePlanClassId": "CP_EM_MONTHLY_001",
      "chargePlanId": "CP_EM_MONTHLY_001",
      "externalId": "0050569276821EDA9C8A0D14F0D54BDB",
      "periodStart": "2019-03-27T00:00:00Z",
      "periodEnd": "2020-07-03T06:14:43Z",
      "sapBillCycleDate": "1970-01-01T00:00:00Z",
      "mappingTableParamName": "MT_MIGP_LCVP_NTE",
      "mappingTableId": "1100000124-CP_MIGP_FLEX_REC-20251118163447.57048301",
      "userTechName": "LCVPCP",
      "userServiceId": "7000794208",
      "accountAssignmentName": "POSTPAID_REFERENCE",
      "accountId": "910000311191",
      "accountType": "postpaid"
    }
  ]
}
```

### Field Descriptions
| Field | Type | Description |
|-------|------|-------------|
| contractId | String | Unique identifier for the charging contract |
| subscriberAccountId | String | Subscriber account identifier |
| chargePlanClassId | String | Charge plan class identifier |
| chargePlanId | String | Charge plan identifier |
| externalId | String | External system identifier |
| periodStart | Date | Contract period start date |
| periodEnd | Date | Contract period end date |
| sapBillCycleDate | Date | SAP billing cycle date |
| mappingTableParamName | String | Mapping table parameter name |
| mappingTableId | String | Associated mapping table identifier |
| userTechName | String | User technical name |
| userServiceId | String | User service identifier |
| accountAssignmentName | String | Account assignment name |
| accountId | String | Account identifier |
| accountType | String | Account type (e.g., "postpaid", "prepaid") |

### Example Requests
```bash
GET https://your-service.cfapps.eu10.hana.ondemand.com/cc/CP_ChargingContractFind


---

## Catalog_MappingTableFind

### Endpoint
```
GET /cc/Catalog_MappingTableFind
```

### Description
Retrieves mapping table data from the catalog service. Supports filtering by mapping table IDs or mapping table class IDs.

### Response Structure
```json
{
  "value": [
    {
      "mappingTableId": "0050569276821EEB978AB47499730FA9",
      "mappingTableClassId": "Price Table",
      "owner": "DTE01",
      "rowId": "0050569276821EEB978AB66918E0EFA9",
      "start": "2021-01-22T00:00:00Z",
      "end": "9999-12-31T23:59:59Z",
      "portfolioID": "P1",
      "lineNumber": "1",
      "percentOfSubscription": 10.0,
      "ntePrice": 0.045
    }
  ]
}
```

### Field Descriptions
| Field | Type | Description |
|-------|------|-------------|
| mappingTableId | String | Unique identifier for the mapping table |
| mappingTableClassId | String | Mapping table class identifier |
| owner | String | Owner of the mapping table |
| rowId | String | Unique identifier for the row |
| start | Date | Row validity start date |
| end | Date | Row validity end date |
| portfolioID | String | Portfolio identifier |
| lineNumber | String | Line number within the mapping table |
| percentOfSubscription | Double | Percentage of subscription allocation |
| ntePrice | Double | NTE (Non-Tariff Element) price |

### Example Requests
```bash
GET https://your-service.cfapps.eu10.hana.ondemand.com/cc/Catalog_MappingTableFind

```
---

## Catalog_MappingTableFind_Test

### Endpoint
```
GET /cc/Catalog_MappingTableFind_Test
```

### Description
Retrieves mapping table data from the catalog service. Supports filtering by mapping table IDs or mapping table class IDs.

### Response Structure
```json
{
  "value": [
    {
      "mappingTableId": "0050569276821EEB978AB47499730FA9",
      "mappingTableClassId": "Price Table",
      "owner": "DTE01",
      "rowId": "0050569276821EEB978AB66918E0EFA9",
      "start": "2021-01-22T00:00:00Z",
      "end": "9999-12-31T23:59:59Z",
      "portfolioID": "P1",
      "lineNumber": "1",
      "percentOfSubscription": 10.0,
      "ntePrice": 0.045
    }
  ]
}
```

### Field Descriptions
| Field | Type | Description |
|-------|------|-------------|
| mappingTableId | String | Unique identifier for the mapping table |
| mappingTableClassId | String | Mapping table class identifier |
| owner | String | Owner of the mapping table |
| rowId | String | Unique identifier for the row |
| start | Date | Row validity start date |
| end | Date | Row validity end date |
| portfolioID | String | Portfolio identifier |
| lineNumber | String | Line number within the mapping table |
| percentOfSubscription | Double | Percentage of subscription allocation |
| ntePrice | Double | NTE (Non-Tariff Element) price |

### Example Requests
```bash
GET https://your-service.cfapps.eu10.hana.ondemand.com/cc/Catalog_MappingTableFind_Test

```
---

## SMTM_MappingTableFind

### Endpoint
```
GET /cc/SMTM_MappingTableFind
```

### Description
Retrieves mapping table data from the subscriber mapping table management service. Supports filtering by mapping table IDs, mapping table class IDs, or subscriber account IDs.

### Response Structure
```json
{
  "value": [
    {
      "mappingTableId": "1100000124-CP_MIGP_FLEX_REC-20251118163447.5704820",
      "mappingTableClassId": "MTC_MIGP_NTE_TABLE_V1",
      "subscriberAccountId": "1100000124",
      "rowId": "1",
      "start": "2025-11-01T00:00:00Z",
      "end": "2026-10-31T00:00:00Z",
      "portfolioID": "P1",
      "lineNumber": "1",
      "percentOfSubscription": 10.0,
      "ntePrice": 0.0,
      "priceGroup": "D",
      "nteFee": 0.0,
      "fixedFee": null,
      "proRationEndDate": "10/31/2026"
    }
  ]
}
```

### Field Descriptions
| Field | Type | Description |
|-------|------|-------------|
| mappingTableId | String | Unique identifier for the mapping table |
| mappingTableClassId | String | Mapping table class identifier |
| subscriberAccountId | String | Subscriber account identifier |
| rowId | String | Unique identifier for the row |
| start | Date | Row validity start date |
| end | Date | Row validity end date |
| portfolioID | String | Portfolio identifier |
| lineNumber | String | Line number within the mapping table |
| percentOfSubscription | Double | Percentage of subscription allocation |
| ntePrice | Double | NTE (Non-Tariff Element) price |
| priceGroup | String | Price group identifier |
| nteFee | Double | NTE fee amount |
| fixedFee | Double | Fixed fee amount |
| proRationEndDate | String | Pro-ration end date |

### Example Requests
```bash
GET https://your-service.cfapps.eu10.hana.ondemand.com/cc/SMTM_MappingTableFind
---

## CDEICustomerDataExport

### Endpoint
```
GET /cc/CDEICustomerDataExport
```

### Description
Retrieves customer data export information including subscriber accounts, external accounts, and charging contracts. Requires at least one filter parameter: `subscriberAccountId` or `chargingContractId`.

### Response Structure

#### When filtering by subscriberAccountId:
```json
{
  "value": [
    {
      "chargingContractId": "3500000041",
      "subscriberAccountId": "1100802149"
    },
    {
      "chargingContractId": "3500000042",
      "subscriberAccountId": "1100802149"
    }
  ]
}
```

#### When filtering by chargingContractId:
```json
{
  "value": [
    {
      "chargingContractId": "3500004790",
      "subscriberAccountId": "1100000124"
    }
  ]
}
```

While Not use the filter option
```json
  {
    "error": {
        "code": "400",
        "message": "Neither the subscriber account ID or the root charging contract ID is provided in the request.",
        "@Common.numericSeverity": 4
    }
}
```

### Field Descriptions
| Field | Type | Description |
|-------|------|-------------|
| chargingContractId | String | Unique identifier for the charging contract (key) |
| subscriberAccountId | String | Subscriber account identifier |

### Example Requests
```bash
# Get data by subscriber account ID
GET https://your-service.cfapps.eu10.hana.ondemand.com/cc/CDEICustomerDataExport
---