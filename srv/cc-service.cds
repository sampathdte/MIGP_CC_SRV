namespace cc.proxy;

service CCProxyService @(path: '/cc') {
  function healthCheck() returns String;

  action getSchema(url: String) returns String;

  entity CP_ChargingContractFind {
    key contractId            : String;
        subscriberAccountId   : String;
        chargePlanClassId     : String;
        chargePlanId          : String;
        externalId            : String;
        periodStart           : Date;
        periodEnd             : Date;
        sapBillCycleDate      : Date;
        mappingTableParamName : String;
        mappingTableId        : String;
        userTechName          : String;
        userServiceId         : String;
        accountAssignmentName : String;
        accountId             : String;
        accountType           : String;
  }

  entity Catalog_MappingTableFind {
    key mappingTableId        : String;
        mappingTableClassId   : String;
        owner                 : String;
        subscriberAccountId   : String;
        rowId                 : String;
        start                 : Date;
        end                   : Date;
        portfolioID           : String;
        lineNumber            : String;
        percentOfSubscription : Double;
        ntePrice              : Double;
        energyPrice           : Double;
        energyCreditPrice     : Double;
        capacityCreditPrice   : Double;
        priceType             : String;
        lotNumber             : String;
        recPrice              : Double;
        customerType          : String;
        lcoePrice             : Double;
        priceEndDate          : Date;
        priceGroup            : String;
        nteFee                : Double;
        fixedFee              : Double;
        proRationEndDate      : Date;
  }

  entity SMTM_MappingTableFind {
    key mappingTableId        : String;
        mappingTableClassId   : String;
        subscriberAccountId   : String;
        rowId                 : String;
        start                 : Date;
        end                   : Date;
        portfolioID           : String;
        lineNumber            : String;
        percentOfSubscription : Double;
        ntePrice              : Double;
        priceGroup            : String;
        nteFee                : Double;
        fixedFee              : Double;
        proRationEndDate      : Date;
  }

  entity CDEICustomerDataExport {
    key subscriberAccountId       : String;
        subscriberId              : String;
        noTax                     : String;
        externalAccountId         : String;
        chargingContractId        : String;
        chargingContractRevisionDate : Date;
        chargePlanClassId         : String;
        chargePlanId              : String;
        externalId                : String;
        chargingContractRevisionEndDate   : Date;
        sapBillCycleDate          : Date;
        priceKey                  : String;
        priceTableId              : String;
        accountAssignmentName     : String;
        accountId                 : String;
        chargingContractItemId    : String;
        chargeActivationId        : String;
        lastActivationDate        : Date;
        mappingTableId            : String;
        mappingTableClassId       : String;
        rowId                     : String;
        start                     : Date;
        end                       : Date;
        portfolioID               : String;
        lineNumber                : String;
        percentOfSubscription     : Double;
        ntePrice                  : Double;
        userTechName              : String;
        userServiceId             : String;
        allowanceId               : String;
        allowancePlanId           : String;
  }

    entity Catalog_MappingTableFind_Test {
    key mappingTableId        : String;
        mappingTableClassId   : String;
        owner                 : String;
        subscriberAccountId   : String;
        rowId                 : String;
        start                 : Date;
        end                   : Date;
        portfolioID           : String;
        lineNumber            : String;
        percentOfSubscription : Double;
        ntePrice              : Double;
        energyPrice           : Double;
        energyCreditPrice     : Double;
        capacityCreditPrice   : Double;
        priceType             : String;
        lotNumber             : String;
        recPrice              : Double;
        customerType          : String;
        lcoePrice             : Double;
        priceEndDate          : String;
        priceGroup            : String;
        nteFee                : Double;
        fixedFee              : Double;
        proRationEndDate      : String;
  }
}

type Contract {
  subscriberAccountId : String;
  contractId          : String;
  chargePlanClassId   : String;
  operationalStatus   : String;
  mappingTableRefs    : array of MappingTableRef;
}

type MappingTableRef {
  name           : String;
  mappingTableId : String;
}

type MappingTable {
  mappingTableId       : String;
  mappingTableClassId  : String;
  name                 : String;
  description          : String;
  effectiveDate        : String;
  rows                 : array of MappingRow;
}

type MappingRow {
  rowId     : String;
  columns   : array of MappingColumn;
  flat      : LargeString;
}

type MappingColumn {
  name  : String;
  value : String;
}

type Customer {
  customerId            : String;
  customerName          : String;
  customerType          : String;
  status                : String;
  creationDate          : String;
  lastModifiedDate      : String;
  address               : Address;
  contactInfo           : ContactInfo;
  accountNumbers        : array of String;
  subscriptionAccounts  : array of SubscriptionAccount;
}

type Address {
  street                : String;
  city                  : String;
  state                 : String;
  postalCode            : String;
  country               : String;
}

type ContactInfo {
  email                 : String;
  phone                 : String;
  fax                   : String;
}

type SubscriptionAccount {
  accountId             : String;
  accountName           : String;
  accountType           : String;
  status                : String;
}
