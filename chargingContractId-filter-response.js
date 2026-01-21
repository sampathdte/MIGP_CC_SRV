[
        {
            "status": "return",
            "customerData": {
                "mappingTable": {
                    "id": "1100000124-CP_MIGP_FLEX_REC-20251118163447.57048301",
                    "mappingTableClassId": "MTC_MIGP_LCVP_NTE",
                    "subscriberAccountId": 1100000124,
                    "row": [
                        {
                            "id": 1,
                            "start": "2025-01-01T00:00:00",
                            "end": "9999-12-31T00:00:00",
                            "column": [
                                {
                                    "name": "PortfolioID",
                                    "string": "P1"
                                },
                                {
                                    "name": "LineNumber",
                                    "string": 1
                                },
                                {
                                    "name": "PercentOfSubscription",
                                    "number": 35
                                },
                                {
                                    "name": "NTEPrice",
                                    "number": 0
                                }
                            ]
                        },
                        {
                            "id": 2,
                            "start": "2025-01-01T00:00:00",
                            "end": "9999-12-31T00:00:00",
                            "column": [
                                {
                                    "name": "PortfolioID",
                                    "string": "P3"
                                },
                                {
                                    "name": "LineNumber",
                                    "string": 1
                                },
                                {
                                    "name": "PercentOfSubscription",
                                    "number": 20
                                },
                                {
                                    "name": "NTEPrice",
                                    "number": 0
                                }
                            ]
                        }
                    ]
                },
                "chargingContract": {
                    "chargingContractId": 3500004790,
                    "revision": [
                        {
                            "date": "2025-01-01T00:00:00",
                            "chargingContractRevision": {
                                "id": 3500004790,
                                "subscriberAccountId": 1100000124,
                                "chargingContractItemRevision": {
                                    "chargePlanClassId": "CP_MIGP_FLEX_REC",
                                    "id": "CP_MIGP_FLEX_REC",
                                    "externalId": "000D3A0407EB1FE0AEF27A7776690302",
                                    "end": "2026-12-31T23:59:59",
                                    "parameter": [
                                        {
                                            "name": "SAP_BILL_CYCLE_DATE",
                                            "date": "2025-01-01T00:00:00"
                                        },
                                        {
                                            "name": "MT_MIGP_LCVP_NTE",
                                            "string": "1100000124-CP_MIGP_FLEX_REC-20251118163447.57048301"
                                        }
                                    ],
                                    "userTechnicalIdentifier": {
                                        "name": "LCVPCP",
                                        "userServiceId": 7000794208
                                    },
                                    "accountAssignment": {
                                        "name": "Default",
                                        "accountId": 910000125716
                                    }
                                }
                            }
                        },
                        {
                            "date": "2026-12-31T23:59:59",
                            "chargingContractRevision": {
                                "id": 3500004790,
                                "subscriberAccountId": 1100000124
                            }
                        }
                    ],
                    "contractState": {
                        "chargingContractId": 3500004790,
                        "chargingContractItemState": [
                            {
                                "chargingContractItemId": "CP_MIGP_FLEX_REC",
                                "chargeActivationState": [
                                    {
                                        "chargeActivationId": "C_MIGP_FLEX_LCVP",
                                        "active": {
                                            "lastActivationDate": "2026-01-01T00:00:00"
                                        }
                                    },
                                    {
                                        "chargeActivationId": "C_MIGP_REC_CHARGE",
                                        "neverActivated": "",
                                        "counter": {
                                            "name": "rec qty",
                                            "value": 0
                                        }
                                    }
                                ]
                            },
                            {
                                "chargingContractItemId": 5238153,
                                "chargeActivationState": {
                                    "chargeActivationId": "AL_ADDITIONAL_CHARGE",
                                    "suspended": {
                                        "lastActivationDate": "2026-01-01T00:00:00"
                                    },
                                    "counter": {
                                        "name": "RoundingBIT",
                                        "value": 0
                                    }
                                }
                            },
                            {
                                "chargingContractItemId": 5238378,
                                "chargeActivationState": {
                                    "chargeActivationId": "AL_ADDITIONAL_CHARGE",
                                    "active": {
                                        "lastActivationDate": "2026-01-01T00:00:00"
                                    },
                                    "counter": {
                                        "name": "RoundingBIT",
                                        "value": 0
                                    }
                                }
                            }
                        ]
                    },
                    "allowance": [
                        {
                            "id": 5238153,
                            "allowancePlanId": "AP_ADDITIONAL_CHARGE",
                            "parent": {
                                "chargingContractItem": {
                                    "id": "CP_MIGP_FLEX_REC",
                                    "externalId": "000D3A0407EB1FE0AEF27A7776690302"
                                }
                            },
                            "status": "expired",
                            "validityPeriod": {
                                "start": "2025-12-01T00:00:00",
                                "end": "2026-01-01T00:00:00"
                            },
                            "currency": "USD",
                            "accountAssignment": {
                                "accountId": 910000125716,
                                "type": "postpaid"
                            },
                            "parameter": {
                                "name": "CHARGE_TYPE",
                                "string": "LCVP_FLEX"
                            }
                        },
                        {
                            "id": 5238378,
                            "allowancePlanId": "AP_ADDITIONAL_CHARGE",
                            "parent": {
                                "chargingContractItem": {
                                    "id": "CP_MIGP_FLEX_REC",
                                    "externalId": "000D3A0407EB1FE0AEF27A7776690302"
                                }
                            },
                            "status": "active",
                            "validityPeriod": {
                                "start": "2026-01-01T00:00:00",
                                "end": "2026-02-01T00:00:00"
                            },
                            "currency": "USD",
                            "accountAssignment": {
                                "accountId": 910000125716,
                                "type": "postpaid"
                            },
                            "parameter": {
                                "name": "CHARGE_TYPE",
                                "string": "LCVP_FLEX"
                            }
                        }
                    ]
                }
            }
        }
    ]