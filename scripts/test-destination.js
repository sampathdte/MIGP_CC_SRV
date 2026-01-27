const { loadConfig } = require('../srv/lib/config');
const { getDestination } = require("@sap-cloud-sdk/core");

async function testGetDestination() {
  console.log('=== Testing getDestination Function ===\n');

  // Test 1: Check if getDestination is available
  console.log('Test 1: Checking if getDestination is available...');
  if (typeof getDestination === 'function') {
    console.log('✓ getDestination function is available\n');
  } else {
    console.log('✗ getDestination function is not available\n');
    return;
  }

  // Test 2: Test with environment variable
  console.log('Test 2: Testing with DESTINATION environment variable...');
  const destinationName = process.env.DESTINATION;
  if (destinationName) {
    console.log(`  DESTINATION env var is set to: "${destinationName}"`);
    try {
      const destination = await getDestination(destinationName);
      if (destination) {
        console.log('✓ Successfully retrieved destination');
        console.log('  Destination properties:');
        console.log('    - URL:', destination.URL || destination.url || 'NOT SET');
        console.log('    - User:', destination.User || destination.username || 'NOT SET');
        console.log('    - Password:', destination.Password || destination.password ? '***SET***' : 'NOT SET');
        console.log('    - Authentication:', destination.Authentication || 'NOT SET');
        console.log('    - All properties:', Object.keys(destination).join(', '));
        console.log('');
      } else {
        console.log('✗ Destination returned null/undefined\n');
      }
    } catch (error) {
      console.log('✗ Error retrieving destination:', error.message);
      console.log('  Error details:', error);
      console.log('');
    }
  } else {
    console.log('  DESTINATION env var is not set (this is OK for local testing)');
    console.log('  To test with a real destination, set: export DESTINATION=your-destination-name\n');
  }

  // Test 3: Test loadConfig function
  console.log('Test 3: Testing loadConfig function...');
  try {
    const config = await loadConfig();
    if (config) {
      console.log('✓ Successfully loaded config');
      console.log('  Config structure:');
      if (config.soap) {
        console.log('    - soap.endpoints.contractProvisioning:', config.soap.endpoints?.contractProvisioning || 'NOT SET');
        console.log('    - soap.endpoints.catalog:', config.soap.endpoints?.catalog || 'NOT SET');
        console.log('    - soap.endpoints.customerDataExport:', config.soap.endpoints?.customerDataExport || 'NOT SET');
        console.log('    - soap.wsse.username:', config.soap.wsse?.username || 'NOT SET');
        console.log('    - soap.wsse.password:', config.soap.wsse?.password ? '***SET***' : 'NOT SET');
        console.log('    - soap.wsse.passwordType:', config.soap.wsse?.passwordType || 'NOT SET');
        console.log('    - soap.timeoutsMs.connect:', config.soap.timeoutsMs?.connect || 'NOT SET');
        console.log('    - soap.timeoutsMs.request:', config.soap.timeoutsMs?.request || 'NOT SET');
      } else {
        console.log('    - Config does not have soap property');
        console.log('    - Config keys:', Object.keys(config).join(', '));
      }
      console.log('');
    } else {
      console.log('✗ Config returned null/undefined\n');
    }
  } catch (error) {
    console.log('✗ Error loading config:', error.message);
    console.log('  Error details:', error);
    console.log('');
  }

  // Test 4: Test with mock destination data
  console.log('Test 4: Testing transformation with mock destination data...');
  const { transformDestinationToConfig } = require('../srv/lib/config');
  
  const mockDestination = {
    URL: 'https://example.com/api',
    User: 'testuser',
    Password: 'testpass',
    Authentication: 'BasicAuthentication',
    passwordType: 'PasswordText',
    includeCreated: false,
    connectTimeout: 5000,
    requestTimeout: 30000
  };

  console.log('  Mock destination:', {
    URL: mockDestination.URL,
    User: mockDestination.User,
    Password: '***',
    Authentication: mockDestination.Authentication
  });

  try {
    const transformedConfig = transformDestinationToConfig(mockDestination);
    if (transformedConfig) {
      console.log('✓ Successfully transformed destination to config');
      console.log('  Transformed config:');
      console.log('    - contractProvisioning:', transformedConfig.soap.endpoints.contractProvisioning);
      console.log('    - catalog:', transformedConfig.soap.endpoints.catalog);
      console.log('    - customerDataExport:', transformedConfig.soap.endpoints.customerDataExport);
      console.log('    - username:', transformedConfig.soap.wsse.username);
      console.log('    - password:', transformedConfig.soap.wsse.password ? '***SET***' : 'NOT SET');
      console.log('    - passwordType:', transformedConfig.soap.wsse.passwordType);
      console.log('    - connect timeout:', transformedConfig.soap.timeoutsMs.connect);
      console.log('    - request timeout:', transformedConfig.soap.timeoutsMs.request);
      console.log('');
    } else {
      console.log('✗ Transformation returned null\n');
    }
  } catch (error) {
    console.log('✗ Error transforming destination:', error.message);
    console.log('  Error details:', error);
    console.log('');
  }

  // Test 5: Test with invalid destination
  console.log('Test 5: Testing transformation with invalid destination data...');
  const invalidDestinations = [
    null,
    undefined,
    {},
    { URL: '' },
    { url: null }
  ];

  invalidDestinations.forEach((invalidDest, index) => {
    const result = transformDestinationToConfig(invalidDest);
    if (result === null) {
      console.log(`  ✓ Test ${index + 1}: Correctly returned null for invalid destination`);
    } else {
      console.log(`  ✗ Test ${index + 1}: Should return null but got:`, result);
    }
  });
  console.log('');

  console.log('=== Test Summary ===');
  console.log('If you see errors above, check:');
  console.log('1. @sap-cloud-sdk/core is properly installed');
  console.log('2. DESTINATION environment variable is set (if testing with real destination)');
  console.log('3. BTP destination service is accessible (if running in BTP environment)');
  console.log('4. For local testing, ensure fallback config files exist\n');
}

// Run the test
testGetDestination().catch(error => {
  console.error('Test failed with error:', error);
  process.exit(1);
});

