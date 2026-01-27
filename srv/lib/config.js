const fs = require('fs');
const path = require('path');
const { getDestination } = require("@sap-cloud-sdk/core");

/**
 * Transforms BTP destination to expected config structure
 * @param {Object} destination - BTP destination object
 * @returns {Object} Config object with soap.endpoints and soap.wsse
 */
function transformDestinationToConfig(destination) {
  if (!destination) return null;

  // Extract base URL from destination
  const baseUrl = destination.URL || destination.url || '';
  if (!baseUrl) return null;

  // Remove trailing slash from base URL
  const cleanBaseUrl = baseUrl.replace(/\/$/, '');

  // Extract endpoint paths from destination properties or use defaults
  const contractProvisioningPath = '/contractProvisioning';
  const catalogPath = '/catalog';
  const customerDataExportPath = '/customerDataExport';

  // Extract WSSE credentials
  const username = destination.User || destination.username || destination.UserName;
  const password = destination.Password || destination.password;

  // Build config structure
  const config = {
    soap: {
      endpoints: {
        contractProvisioning: cleanBaseUrl + contractProvisioningPath,
        catalog: cleanBaseUrl + catalogPath,
        customerDataExport: cleanBaseUrl + customerDataExportPath,
        checkConnection: cleanBaseUrl + '/mockCalculatorSoap?WSDL'
      },
      wsse: {
        username: username,
        password: password,
        passwordType: destination.passwordType || 'PasswordText',
        includeCreated: destination.includeCreated || false
      },
      timeoutsMs: {
        connect: destination.connectTimeout || destination.connectTimeoutMs || 10000,
        request: destination.requestTimeout || destination.requestTimeoutMs || 60000
      }
    }
  };

  return config;
}

const loadConfig = async () => {
  // Try to get BTP destination first
  const destinationName = process.env.DESTINATION;
  if (destinationName) {
    try {
      const destination = await getDestination(destinationName);
      console.log("[DESTINATION]", destination);
      
      if (destination) {
        const transformedConfig = transformDestinationToConfig(destination);
        if (transformedConfig) {
          return transformedConfig;
        }
      }
    } catch (error) {
      console.warn(`Failed to load destination "${destinationName}":`, error.message);
    }
  }

  // Fallback to environment variable config
  const envJson = process.env.CC_PROXY_CONFIG;
  if (envJson) {
    try {
      return JSON.parse(envJson);
    } catch (error) {
      console.warn('Failed to parse CC_PROXY_CONFIG:', error.message);
    }
  }

  // Fallback to local config file
  const localPath = path.join(process.cwd(), 'config', 'local-config.json');
  if (fs.existsSync(localPath)) {
    try {
      return JSON.parse(fs.readFileSync(localPath, 'utf8'));
    } catch (error) {
      console.warn('Failed to load local config:', error.message);
    }
  }

  // Fallback to default config
  const defPath = path.join(process.cwd(), 'config', 'default-config.json');
  try {
    return JSON.parse(fs.readFileSync(defPath, 'utf8'));
  } catch (error) {
    throw new Error(`Failed to load default config: ${error.message}`);
  }
}

module.exports = { loadConfig, transformDestinationToConfig };
