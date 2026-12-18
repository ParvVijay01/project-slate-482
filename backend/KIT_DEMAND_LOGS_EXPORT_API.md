# Kit Demand Logs Export API Documentation

## Overview

This API endpoint allows you to export all kit demand logs within a specified date range to an Excel file. Kit demand logs track requests for kits and their associated subkits.

## Endpoint

**GET** `/api/kits/export-demand-logs`

## Authentication

Requires a valid JWT token (Bearer authentication)

## Query Parameters

| Parameter   | Type   | Required | Format     | Description                  |
| ----------- | ------ | -------- | ---------- | ---------------------------- |
| `startDate` | String | Yes      | YYYY-MM-DD | Start date of the date range |
| `endDate`   | String | Yes      | YYYY-MM-DD | End date of the date range   |

## Response Fields

The Excel file contains the following columns:

| Column          | Description                                 |
| --------------- | ------------------------------------------- |
| Type            | Kit or SubKit                               |
| Parent Kit Name | Name of the parent kit                      |
| Parent Qty      | Quantity of parent kit demanded             |
| SubKit Name     | Name of the subkit (indented with └─)       |
| SubKit Qty      | Quantity of subkit demanded                 |
| SubKit Date     | Date when subkit was added to demand        |
| Total SubKits   | Number of subkits (only shown for Kit rows) |
| Created At      | When the demand log record was created      |
| Updated At      | When the demand log record was last updated |

## Data Structure in Excel

### Kit Records

- **Type**: Kit
- Bold styling with light blue background
- Shows parent kit information
- Displays total count of subkits
- If subkits exist, they appear as separate rows below

### SubKit Records

- **Type**: SubKit
- Indented name (└─ prefix)
- Shows individual subkit quantities and dates
- Grouped under their parent kit

## Example Usage

### Using cURL

```bash
curl -X GET "http://localhost:3000/api/kits/export-demand-logs?startDate=2024-01-01&endDate=2024-12-31" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output kit_demand_logs.xlsx
```

### Using JavaScript (Axios)

```javascript
const axios = require("axios");
const fs = require("fs");

async function downloadKitDemandLogs() {
  try {
    const response = await axios({
      method: "GET",
      url: "http://localhost:3000/api/kits/export-demand-logs",
      params: {
        startDate: "2024-01-01",
        endDate: "2024-12-31",
      },
      headers: {
        Authorization: `Bearer ${YOUR_JWT_TOKEN}`,
      },
      responseType: "arraybuffer",
    });

    fs.writeFileSync("kit_demand_logs.xlsx", response.data);
    console.log("Kit demand logs downloaded successfully!");
  } catch (error) {
    console.error("Error:", error.response?.data || error.message);
  }
}

downloadKitDemandLogs();
```

### Using Postman

1. Method: **GET**
2. URL: `http://localhost:3000/api/kits/export-demand-logs`
3. Add Query Params:
   - `startDate`: `2024-01-01`
   - `endDate`: `2024-12-31`
4. Add Header:
   - `Authorization`: `Bearer YOUR_JWT_TOKEN`
5. Click **Send and Download**

### Frontend (React) Example

```javascript
const downloadKitDemandLogs = async (startDate, endDate) => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `${API_URL}/api/kits/export-demand-logs?startDate=${startDate}&endDate=${endDate}`,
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
    a.download = `Kit_Demand_Logs_${startDate}_to_${endDate}.xlsx`;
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
downloadKitDemandLogs("2024-01-01", "2024-12-31");
```

## Response Codes

| Status Code | Description                                      |
| ----------- | ------------------------------------------------ |
| 200         | Success - Excel file returned                    |
| 400         | Bad Request - Missing or invalid date parameters |
| 404         | Not Found - No demand logs found in date range   |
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
  "message": "No kit demand logs found in the specified date range"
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
4. **Database Query** → Fetches KitDemandLogs within date range (by createdAt)
5. **Data Population** → Populates Kit and SubKit references
6. **Data Processing** → Flattens and formats for Excel
7. **Excel Generation** → Creates workbook with formatted data
8. **Response** → Sends Excel file as downloadable attachment

## Technical Details

### Database Query

- Collection: `KitDemandLogs`
- Filter: `createdAt` between startDate and endDate
- Populate:
  - `parentId` → Kit details (name, description, totalQty)
  - `subkits.subkitId` → SubKit details (name, totalQty)
- Query: `.lean()` for optimal performance

### Schema Structure

```javascript
{
  parentName: String,
  parentId: ObjectId (ref: Kit),
  parentQty: Number,
  subkits: [{
    subkitName: String,
    subkitId: ObjectId (ref: SubKits),
    qty: Number,
    date: Date
  }],
  createdAt: Date,
  updatedAt: Date
}
```

### Record Flattening

- One row per parent kit demand
- SubKit entries as separate rows under their parent kit
- Parent kit info repeated for each subkit row

### Date Handling

- Input dates parsed to Date objects
- End date extended to 23:59:59.999 to include entire day
- Filtering done on `createdAt` timestamp
- All dates converted to IST (UTC+5:30) for display
- Handles null/invalid dates gracefully with "N/A"

## Performance Considerations

- Uses `.lean()` for faster query execution
- Single database query with population
- Single-pass data processing for flattening
- Streams Excel directly to response without intermediate storage

## File Output

- **Format**: Excel (.xlsx)
- **Filename**: `Kit_Demand_Logs_YYYY-MM-DD_to_YYYY-MM-DD.xlsx`
- **Sheet Name**: "Kit Demand Logs"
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

- Date filtering uses `createdAt` field (record creation time)
- SubKit date refers to when the subkit was added to the demand
- Multiple subkits per kit are supported (each as separate row)
- Parent name falls back to populated parentId.name if not provided
- SubKit names fall back to subkitName or populated subkitId.name
- If kit/subkit data is not found, names show as "N/A"
- Date filtering includes entire end date (23:59:59.999)

## Use Cases

- Tracking kit demand history
- Planning kit procurement based on demand
- Analyzing demand patterns over time
- Generating reports for inventory planning
- Reconciling demand with actual inventory
- Identifying high-demand kits and subkits

## Related Endpoints

- `GET /api/kits/export-inventory` - Export current kit inventory with remaining quantities
- `GET /api/kits/export-extra-assignments` - Export extra kit assignments
- `GET /api/kits/get-kit-demand` - Get demand data (non-Excel)
- `POST /api/kits/add-kit-demand` - Add new kit demand

## Difference from Other Export APIs

| Feature    | Inventory Export         | Extra Assignments Export | Demand Logs Export         |
| ---------- | ------------------------ | ------------------------ | -------------------------- |
| Purpose    | Current stock levels     | Actual distributions     | Requested demands          |
| Date Field | N/A (current data)       | `date` (assignment date) | `createdAt` (log creation) |
| Tracks     | Available vs distributed | Who got what             | What was requested         |
| Use Case   | Stock management         | Distribution tracking    | Demand planning            |
