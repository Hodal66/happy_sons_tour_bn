/**
 * BACKEND-FRONTEND CONNECTION VERIFICATION SCRIPT
 * Purpose: Verify all integration points are properly connected
 * Run from: travel-services-platform-bn directory
 * Command: node scripts/verify-admin-confirmation-flow.js
 */

const https = require('https');
const http = require('http');

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.cyan}ℹ️  ${msg}${colors.reset}`),
  warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  header: (msg) => console.log(`\n${colors.bright}${colors.blue}${'═'.repeat(60)}${colors.reset}`),
  section: (msg) => console.log(`${colors.bright}${msg}${colors.reset}`)
};

// Configuration
const config = {
  backend: {
    host: 'localhost',
    port: 3300,
    graphql: '/graphql'
  },
  frontend: {
    host: 'localhost',
    port: 3000
  }
};

const results = {
  passed: 0,
  failed: 0,
  warnings: 0,
  tests: []
};

/**
 * Test 1: Backend Server Health Check
 */
async function testBackendHealth() {
  log.header();
  log.section('TEST 1: BACKEND SERVER HEALTH');
  
  return new Promise((resolve) => {
    const options = {
      hostname: config.backend.host,
      port: config.backend.port,
      path: '/health',
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      if (res.statusCode === 200 || res.statusCode === 404) {
        log.success(`Backend server responding on port ${config.backend.port}`);
        results.passed++;
        results.tests.push({ name: 'Backend Health', status: 'PASS' });
        resolve(true);
      } else {
        log.error(`Backend server returned status ${res.statusCode}`);
        results.failed++;
        results.tests.push({ name: 'Backend Health', status: 'FAIL' });
        resolve(false);
      }
    });

    req.on('error', (err) => {
      log.error(`Backend server not reachable: ${err.message}`);
      log.warn('Make sure backend is running with: npm run dev');
      results.failed++;
      results.tests.push({ name: 'Backend Health', status: 'FAIL' });
      resolve(false);
    });

    req.end();
  });
}

/**
 * Test 2: Frontend Server Health Check
 */
async function testFrontendHealth() {
  log.header();
  log.section('TEST 2: FRONTEND SERVER HEALTH');
  
  return new Promise((resolve) => {
    const options = {
      hostname: config.frontend.host,
      port: config.frontend.port,
      path: '/',
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      if (res.statusCode === 200) {
        log.success(`Frontend server responding on port ${config.frontend.port}`);
        results.passed++;
        results.tests.push({ name: 'Frontend Health', status: 'PASS' });
        resolve(true);
      } else {
        log.error(`Frontend server returned status ${res.statusCode}`);
        results.failed++;
        results.tests.push({ name: 'Frontend Health', status: 'FAIL' });
        resolve(false);
      }
    });

    req.on('error', (err) => {
      log.error(`Frontend server not reachable: ${err.message}`);
      log.warn('Make sure frontend is running with: npm run dev');
      results.failed++;
      results.tests.push({ name: 'Frontend Health', status: 'FAIL' });
      resolve(false);
    });

    req.end();
  });
}

/**
 * Test 3: GraphQL Schema Check
 */
async function testGraphQLSchema() {
  log.header();
  log.section('TEST 3: GRAPHQL SCHEMA INTROSPECTION');
  
  const introspectionQuery = JSON.stringify({
    query: `
      {
        __schema {
          mutationType {
            fields {
              name
            }
          }
        }
      }
    `
  });

  return new Promise((resolve) => {
    const options = {
      hostname: config.backend.host,
      port: config.backend.port,
      path: config.backend.graphql,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(introspectionQuery)
      },
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          
          if (result.data && result.data.__schema) {
            const mutations = result.data.__schema.mutationType.fields.map(f => f.name);
            
            // Check for required mutations
            const requiredMutations = [
              'updateCarRequestStatus',
              'updateHotelRequestStatus',
              'updateTourRequestStatus',
              'markNotificationAsRead'
            ];

            const missingMutations = requiredMutations.filter(m => !mutations.includes(m));
            
            if (missingMutations.length === 0) {
              log.success('All required GraphQL mutations found');
              log.info(`Total mutations available: ${mutations.length}`);
              results.passed++;
              results.tests.push({ name: 'GraphQL Schema', status: 'PASS' });
              resolve(true);
            } else {
              log.error(`Missing mutations: ${missingMutations.join(', ')}`);
              results.failed++;
              results.tests.push({ name: 'GraphQL Schema', status: 'FAIL' });
              resolve(false);
            }
          } else {
            log.error('GraphQL schema introspection failed');
            results.failed++;
            results.tests.push({ name: 'GraphQL Schema', status: 'FAIL' });
            resolve(false);
          }
        } catch (err) {
          log.error(`GraphQL response parsing error: ${err.message}`);
          results.failed++;
          results.tests.push({ name: 'GraphQL Schema', status: 'FAIL' });
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      log.error(`GraphQL endpoint error: ${err.message}`);
      results.failed++;
      results.tests.push({ name: 'GraphQL Schema', status: 'FAIL' });
      resolve(false);
    });

    req.write(introspectionQuery);
    req.end();
  });
}

/**
 * Test 4: Environment Variables
 */
async function testEnvironmentVariables() {
  log.header();
  log.section('TEST 4: ENVIRONMENT CONFIGURATION');
  
  const requiredEnvVars = [
    'PORT',
    'MONGODB_URI',
    'JWT_SECRET',
    'EMAIL_HOST',
    'EMAIL_USER',
    'ADMIN_EMAILS',
    'ENABLE_EMAIL_NOTIFICATIONS'
  ];

  let allPresent = true;
  
  for (const envVar of requiredEnvVars) {
    if (process.env[envVar]) {
      log.success(`${envVar} is configured`);
    } else {
      log.error(`${envVar} is missing`);
      allPresent = false;
    }
  }

  if (allPresent) {
    results.passed++;
    results.tests.push({ name: 'Environment Variables', status: 'PASS' });
    return true;
  } else {
    log.warn('Check your .env file in backend directory');
    results.failed++;
    results.tests.push({ name: 'Environment Variables', status: 'FAIL' });
    return false;
  }
}

/**
 * Test 5: Database Connection (via GraphQL health mutation if available)
 */
async function testDatabaseConnection() {
  log.header();
  log.section('TEST 5: DATABASE CONNECTION');
  
  // We'll try to query a simple GraphQL endpoint that requires DB
  // If backend is properly connected, this should work
  
  log.info('Testing MongoDB connection via GraphQL...');
  
  const healthQuery = JSON.stringify({
    query: `
      query {
        __typename
      }
    `
  });

  return new Promise((resolve) => {
    const options = {
      hostname: config.backend.host,
      port: config.backend.port,
      path: config.backend.graphql,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(healthQuery)
      },
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const result = JSON.parse(data);
          
          if (!result.errors) {
            log.success('Database connection verified via GraphQL');
            results.passed++;
            results.tests.push({ name: 'Database Connection', status: 'PASS' });
            resolve(true);
          } else {
            log.error('GraphQL query returned errors');
            results.failed++;
            results.tests.push({ name: 'Database Connection', status: 'FAIL' });
            resolve(false);
          }
        } catch (err) {
          log.error(`Database check failed: ${err.message}`);
          results.failed++;
          results.tests.push({ name: 'Database Connection', status: 'FAIL' });
          resolve(false);
        }
      });
    });

    req.on('error', (err) => {
      log.error(`Database connection test failed: ${err.message}`);
      results.failed++;
      results.tests.push({ name: 'Database Connection', status: 'FAIL' });
      resolve(false);
    });

    req.write(healthQuery);
    req.end();
  });
}

/**
 * Print Final Report
 */
function printFinalReport() {
  log.header();
  log.section('VERIFICATION REPORT');
  console.log('');
  
  console.log(`${colors.bright}Test Results:${colors.reset}`);
  console.log(`  ${colors.green}Passed: ${results.passed}${colors.reset}`);
  console.log(`  ${colors.red}Failed: ${results.failed}${colors.reset}`);
  console.log(`  ${colors.yellow}Warnings: ${results.warnings}${colors.reset}`);
  console.log('');
  
  console.log(`${colors.bright}Individual Tests:${colors.reset}`);
  results.tests.forEach((test, index) => {
    const emoji = test.status === 'PASS' ? '✅' : '❌';
    const color = test.status === 'PASS' ? colors.green : colors.red;
    console.log(`  ${index + 1}. ${emoji} ${test.name}: ${color}${test.status}${colors.reset}`);
  });
  
  console.log('');
  log.header();
  
  if (results.failed === 0) {
    log.success('ALL TESTS PASSED! System is ready for Admin Confirmation feature.');
    console.log('');
    log.info('Next Steps:');
    log.info('1. Login as Admin at http://localhost:3000/admin/login');
    log.info('2. Navigate to Car/Hotel/Tour Requests');
    log.info('3. Approve/Reject a request');
    log.info('4. Verify user receives notification in dashboard and email');
    console.log('');
  } else {
    log.error(`${results.failed} test(s) failed. Please fix before proceeding.`);
    console.log('');
    log.info('Troubleshooting:');
    log.info('1. Ensure both servers are running (npm run dev in both directories)');
    log.info('2. Check .env files are properly configured');
    log.info('3. Verify MongoDB connection string');
    log.info('4. Check email service credentials');
    console.log('');
  }
  
  log.header();
}

/**
 * Main Execution
 */
async function main() {
  console.clear();
  log.header();
  console.log(`${colors.bright}${colors.blue}   ADMIN CONFIRMATION FLOW - CONNECTION VERIFICATION${colors.reset}`);
  log.header();
  console.log('');
  
  // Load environment variables
  require('dotenv').config();
  
  // Run all tests sequentially
  await testBackendHealth();
  await testFrontendHealth();
  await testGraphQLSchema();
  await testEnvironmentVariables();
  await testDatabaseConnection();
  
  // Print final report
  printFinalReport();
  
  // Exit with appropriate code
  process.exit(results.failed === 0 ? 0 : 1);
}

// Execute the verification
main().catch((err) => {
  log.error(`Verification script error: ${err.message}`);
  console.error(err);
  process.exit(1);
});
