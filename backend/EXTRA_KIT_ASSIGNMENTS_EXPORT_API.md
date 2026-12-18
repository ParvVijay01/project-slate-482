# Extra Kit Assignments Export API Documentation

## Overview

This API endpoint allows you to export all extra kit assignments within a specified date range to an Excel file. Extra kit assignments track all kit and subkit distributions requested by staff members.

## Endpoint

**GET** `/api/kits/export-extra-assignments`

## Authentication

Requires a valid JWT token (Bearer authentication)

## Query Parameters

| Parameter   | Type   | Required | Format     | Description                  |
| ----------- | ------ | -------- | ---------- | ---------------------------- |
| `startDate` | String | Yes      | YYYY-MM-DD | Start date of the date range |
| `endDate`   | String | Yes      | YYYY-MM-DD | End date of the date range   |

## Response Fields

The Excel file contains the following columns:

| Column          | Description                                     |
| --------------- | ----------------------------------------------- |
| Assignment Date | Date when the kit assignment was requested      |
| Asked By        | Name of the person who asked for the assignment |
| Reason          | Reason for the kit assignment                   |
| Type            | Kit or SubKit                                   |
| Kit Name        | Name of the main kit                            |
| Kit Qty         | Quantity of kit assigned                        |
| Kit Date        | Date of kit assignment                          |
| SubKit Name     | Name of the subkit (indented with └─)           |
| SubKit Qty      | Quantity of subkit assigned                     |
| SubKit Date     | Date of subkit assignment                       |
| Created At      | When the assignment record was created          |

## Data Structure in Excel

### Kit Records

- **Type**: Kit
- Bold styling with light blue background
- Shows main kit information
- If subkits exist, they appear as separate rows below

### SubKit Records

- **Type**: SubKit
- Indented name (└─ prefix)
- Shows individual subkit quantities and dates
- Grouped under their parent kit

## Example Usage

### Using cURL

```bash
curl -X GET "http://localhost:3000/api/kits/export-extra-assignments?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output extra_assignments.xlsx
```

### Using JavaScript (Axios)

```javascript
const axios = require("axios");
const fs = require("fs");

async function downloadExtraAssignments() {
  try {
    const response = await axios({
      method: "GET",
      url: "http://localhost:3000/api/kits/export-extra-assignments",
      params: {
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      },
      headers: {
        Authorization: `Bearer ${YOUR_JWT_TOKEN}`,
      },
      responseType: "arraybuffer",
    });

    fs.writeFileSync("extra_assignments.xlsx", response.data);
    console.log("Extra assignments downloaded successfully!");
  } catch (error) {
    console.error("Error:", error.response?.data || error.message);
  }
}

downloadExtraAssignments();
```

### Using Postman

1. Method: **GET**
2. URL: `http://localhost:3000/api/kits/export-extra-assignments`
3. Add Query Params:
   - `startDate`: `2024-01-01`
   - `endDate`: `2024-12-31`
4. Add Header:
   - `Authorization`: `Bearer YOUR_JWT_TOKEN`
5. Click **Send and Download**

### Frontend (React) Example

```javascript
const downloadExtraAssignments = async (startDate, endDate) => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `${API_URL}/api/kits/export-extra-assignments?startDate=${startDate}&endDate=${endDate}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    // Convert to blob and download
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Extra_Assignments_${startDate}_to_${endDate}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);

    console.log("File downloaded successfully!");
  } catch (error) {
    console.error("Download failed:", error.message);
  }
};

// Usage
downloadExtraAssignments("2024-01-01", "2024-12-31");
```

## Response Codes

| Status Code | Description                                      |
| ----------- | ------------------------------------------------ |
| 200         | Success - Excel file returned                    |
| 400         | Bad Request - Missing or invalid date parameters |
| 404         | Not Found - No assignments found in date range   |
| 401         | Unauthorized - Invalid or missing JWT token      |
| 500         | Internal Server Error - Server error occurred    |

## Error Response Format

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

## Example Error Responses

### Missing Date Parameters

```json
{
  "success": false,
  "message": "Both startDate and endDate are required"
}
```

### Invalid Date Format

```json
{
  "success": false,
  "message": "Invalid date format. Use YYYY-MM-DD"
}
```

### No Data Found

```json
{
  "success": false,
  "message": "No extra kit assignments found in the specified date range"
}
```

### Invalid Date Range

```json
{
  "success": false,
  "message": "startDate cannot be after endDate"
}
```

## Data Flow

1. **Client Request** → Sends GET request with date range and JWT token
2. **Authentication** → Validates JWT token
3. **Validation** → Validates date parameters
4. **Database Query** → Fetches ExtraKitAssignments within date range
5. **Data Population** → Populates Kit and SubKit references
6. **Data Processing** → Flattens and formats for Excel
7. **Excel Generation** → Creates workbook with formatted data
8. **Response** → Sends Excel file as downloadable attachment

## Technical Details

### Database Query

- Collection: `ExtraKitAssignments`
- Filter: `date` between startDate and endDate
- Populate: Kit and SubKit details
- Query: `.lean()` for optimal performance

### Record Flattening

- One row per kit assignment
- SubKit entries as separate rows under their parent kit
- All assignment metadata (askedBy, reason) included with each record

### Date Handling

- Input dates parsed to Date objects
- End date extended to 23:59:59.999 to include entire day
- All dates converted to IST (UTC+5:30) for display
- Handles null/invalid dates gracefully with "N/A"

## Performance Considerations

- Uses `.lean()` for faster query execution
- Single database query with population
- Single-pass data processing for flattening
- Streams Excel directly to response without intermediate storage

## File Output

- **Format**: Excel (.xlsx)
- **Filename**: `Extra_Kit_Assignments_YYYY-MM-DD_to_YYYY-MM-DD.xlsx`
- **Sheet Name**: "Extra Kit Assignments"
- **Headers**: Bold, white text on dark blue background
- **Formatting**:
  - Kit rows: Bold with light blue background
  - SubKit rows: Normal formatting, indented with └─
  - Frozen header row for easy scrolling
  - Proper column widths for readability

## Security Features

- JWT authentication required
- Input validation on all parameters
- MongoDB injection protection via Mongoose
- Error messages don't expose sensitive data

## Notes

- Assignment date refers to the date field on the main ExtraKitAssignment record
- Kit/SubKit dates refer to individual assignment dates within the kits array
- Multiple subkits per kit are supported (each as separate row)
- If kit/subkit data is not found, names show as "N/A"
- All names are lowercase (as per schema)
- Date filtering includes entire end date (23:59:59.999)

## Use Cases

- Tracking kit distribution history
- Auditing who requested kits and when
- Generating distribution reports
- Analyzing kit usage patterns
- Inventory reconciliation with assignments
- Staff performance and kit request analysis

## Related Endpoints

- `GET /api/kits/export-inventory` - Export current kit inventory with remaining quantities
- `GET /api/kits/get-extra-distribution-count` - Get counts of extra assignments (non-Excel)
