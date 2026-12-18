/**
 * Test script for Extra Kit Assignments Export API
 *
 * Before running:
 * 1. npm install axios
 * 2. Update BASE_URL with your server URL
 * 3. Update JWT_TOKEN with a valid token
 * 4. Update date range as needed
 */

const axios = require("axios");
const fs = require("fs");
const path = require("path");

// ⚙️ Configuration
const BASE_URL = "http://localhost:3000"; // Update with your server URL
const JWT_TOKEN = "your-jwt-token-here"; // Update with valid token
const START_DATE = "2024-01-01";
const END_DATE = "2024-12-31";

/**
 * Test the Extra Kit Assignments Export API
 */
async function testExtraAssignmentsExport() {
  console.log("🚀 Starting Extra Kit Assignments Export API Test...\n");

  try {
    console.log("📋 Test Configuration:");
    console.log(`   URL: ${BASE_URL}/api/kits/export-extra-assignments`);
    console.log(`   Date Range: ${START_DATE} to ${END_DATE}`);
    console.log(`   Token: ${JWT_TOKEN.substring(0, 20)}...\n`);

    console.log("⏳ Sending request...");

    const response = await axios({
      method: "GET",
      url: `${BASE_URL}/api/kits/export-extra-assignments`,
      params: {
        startDate: START_DATE,
        endDate: END_DATE,
      },
      headers: {
        Authorization: `Bearer ${JWT_TOKEN}`,
      },
      responseType: "arraybuffer",
      timeout: 30000, // 30 seconds timeout
    });

    // Save the Excel file
    const filename = `Extra_Kit_Assignments_${START_DATE}_to_${END_DATE}.xlsx`;
    const filepath = path.join(__dirname, filename);

    fs.writeFileSync(filepath, response.data);

    console.log("✅ SUCCESS!");
    console.log(`   File saved: ${filepath}`);
    console.log(`   File size: ${(response.data.length / 1024).toFixed(2)} KB`);
    console.log(`   Status: ${response.status} ${response.statusText}\n`);

    return true;
  } catch (error) {
    console.error("❌ ERROR!\n");

    if (error.response) {
      // Server responded with error
      console.error("Server Error:");
      console.error(`   Status: ${error.response.status}`);

      // Try to parse error message
      try {
        const errorText = Buffer.from(error.response.data).toString("utf-8");
        const errorJson = JSON.parse(errorText);
        console.error(`   Message: ${errorJson.message}`);
        if (errorJson.error) {
          console.error(`   Details: ${errorJson.error}`);
        }
      } catch (parseError) {
        console.error(`   Raw response: ${error.response.statusText}`);
      }
    } else if (error.request) {
      // Request made but no response
      console.error("Network Error:");
      console.error("   No response received from server");
      console.error("   Please check if the server is running");
    } else {
      // Error setting up request
      console.error("Request Error:");
      console.error(`   ${error.message}`);
    }

    return false;
  }
}

/**
 * Test with invalid parameters
 */
async function testValidation() {
  console.log("\n🧪 Testing validation...\n");

  const testCases = [
    {
      name: "Missing startDate",
      params: { endDate: "2024-12-31" },
      expectedError: "Both startDate and endDate are required",
    },
    {
      name: "Missing endDate",
      params: { startDate: "2024-01-01" },
      expectedError: "Both startDate and endDate are required",
    },
    {
      name: "Invalid date format",
      params: { startDate: "invalid", endDate: "2024-12-31" },
      expectedError: "Invalid date format",
    },
    {
      name: "Start date after end date",
      params: { startDate: "2024-12-31", endDate: "2024-01-01" },
      expectedError: "startDate cannot be after endDate",
    },
  ];

  for (const testCase of testCases) {
    try {
      await axios({
        method: "GET",
        url: `${BASE_URL}/api/kits/export-extra-assignments`,
        params: testCase.params,
        headers: {
          Authorization: `Bearer ${JWT_TOKEN}`,
        },
        responseType: "arraybuffer",
      });

      console.log(`❌ ${testCase.name}: Should have failed but didn't`);
    } catch (error) {
      if (error.response && error.response.status === 400) {
        const errorText = Buffer.from(error.response.data).toString("utf-8");
        const errorJson = JSON.parse(errorText);

        if (errorJson.message.includes(testCase.expectedError)) {
          console.log(`✅ ${testCase.name}: Validation working correctly`);
        } else {
          console.log(`⚠️  ${testCase.name}: Unexpected error message`);
          console.log(`   Expected: ${testCase.expectedError}`);
          console.log(`   Got: ${errorJson.message}`);
        }
      } else {
        console.log(`⚠️  ${testCase.name}: Unexpected error`);
      }
    }
  }
}

// Run tests
(async () => {
  console.log("═══════════════════════════════════════════════════════");
  console.log("  Extra Kit Assignments Export API Test Suite");
  console.log("═══════════════════════════════════════════════════════\n");

  // Test 1: Valid export
  const success = await testExtraAssignmentsExport();

  // Test 2: Validation (only if first test succeeded)
  if (success) {
    await testValidation();
  }

  console.log("\n═══════════════════════════════════════════════════════");
  console.log("    Test Complete");
  console.log("═══════════════════════════════════════════════════════\n");
})();
