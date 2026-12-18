# Kit Inventory Export API Documentation

## Overview

This API endpoint allows you to export a complete inventory report of all kits and subkits with their total quantities and remaining quantities to an Excel file.

## Endpoint

**GET** `/api/kits/export-inventory`

## Authentication

Requires a valid JWT token (Bearer authentication)

## Query Parameters

None required

## Response Fields

The Excel file contains the following columns:

| Column          | Description                                                                        |
| --------------- | ---------------------------------------------------------------------------------- |
| Type            | Kit or SubKit                                                                      |
| Name            | Name of the kit/subkit (SubKits are indented with └─)                              |
| Description     | Kit description                                                                    |
| Target Course   | Target course (nurture, enthuse, nts, test-series, achiever, dropper, all-courses) |
| Is Module       | Whether kit is a module (Yes/No)                                                   |
| Distribution    | Distribution type (0, 1, or 2)                                                     |
| Total Qty       | Total quantity in stock                                                            |
| Distributed Qty | Quantity distributed to students/assignments                                       |
| Remaining Qty   | Available quantity (Total - Distributed)                                           |
| SubKit Count    | Number of subkits (only for kits)                                                  |

## How Remaining Quantity is Calculated

```
Remaining Qty = Total Qty - Distributed Qty
```

**Distributed Qty** is calculated by summing all quantities from:

- ExtraKitAssignments collection
- Each kit and subkit record in the assignments

## Example Usage

### Using cURL

```bash
curl -X GET "http://localhost:3000/api/kits/export-inventory" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output kit_inventory.xlsx
```

### Using JavaScript (Axios)

```javascript
const axios = require("axios");
const fs = require("fs");

async function downloadKitInventory() {
  try {
    const response = await axios({
      method: "GET",
      url: "http://localhost:3000/api/kits/export-inventory",
      headers: {
        Authorization: `Bearer ${YOUR_JWT_TOKEN}`,
      },
      responseType: "arraybuffer",
    });

    fs.writeFileSync("kit_inventory.xlsx", response.data);
    console.log("Kit inventory downloaded successfully!");
  } catch (error) {
    console.error("Error:", error.response?.data || error.message);
  }
}

downloadKitInventory();
```

### Using Postman

1. Method: **GET**
2. URL: `http://localhost:3000/api/kits/export-inventory`
3. Headers:
   - `Authorization`: `Bearer YOUR_JWT_TOKEN`
4. Click **Send and Download**

### Frontend (React) Example

```javascript
const downloadKitInventory = async () => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_URL}/api/kits/export-inventory`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message);
    }

    // Convert to blob and download
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kit_inventory_${new Date().toISOString().split("T")[0]}.xlsx`;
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
downloadKitInventory();
```

## Response Codes

| Status Code | Description                                   |
| ----------- | --------------------------------------------- |
| 200         | Success - Excel file returned                 |
| 404         | Not Found - No kits found in system           |
| 401         | Unauthorized - Invalid or missing JWT token   |
| 500         | Internal Server Error - Server error occurred |

## Error Response Format

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message"
}
```

## Example Error Responses

### No Kits Found

```json
{
  "success": false,
  "message": "No kits found in the system"
}
```

### Server Error

```json
{
  "success": false,
  "message": "Failed to export kit inventory",
  "error": "Error details"
}
```

## Data Structure in Excel

### Kit Records

- **Type**: Kit
- Bold styling with light blue background
- Shows all kit details including description, target course, etc.
- Includes count of subkits

### SubKit Records

- **Type**: SubKit
- Indented name (└─ prefix)
- Grouped under their parent kit
- Limited details (only name, total qty, distributed qty, remaining qty)

## Data Flow

1. **Client Request** → Sends GET request with JWT token
2. **Authentication** → Validates JWT token
3. **Database Query** → Fetches all Kits with populated SubKits
4. **Extra Assignments** → Fetches ExtraKitAssignments for distribution calculation
5. **Calculation** → Calculates distributed and remaining quantities
6. **Excel Generation** → Creates workbook with formatted data
7. **Response** → Sends Excel file as downloadable attachment

## Technical Details

### Database Collections Used

- **Kit** - Main kit records with metadata
- **SubKits** - Subkit records linked to kits
- **ExtraKitAssignments** - Tracks kit distributions to students

### Distribution Calculation

```javascript
// For each kit
const kitDistributed = sumAll(
  ExtraKitAssignments.kits.where(kit._id === currentKit._id).qty,
);

// For each subkit
const subKitDistributed = sumAll(
  ExtraKitAssignments.kits.SUBKITS.where(subKit._id === currentSubKit._id).qty,
);

// Remaining
const remaining = Math.max(0, totalQty - distributedQty);
```

## Performance Considerations

- Uses `.lean()` for faster database queries
- Single query for all kits with populated subkits
- Efficient Map data structure for distribution lookup
- Single-pass calculation through all assignments

## File Output

- **Format**: Excel (.xlsx)
- **Filename**: `Kit_Inventory_YYYY-MM-DD.xlsx`
- **Sheet Name**: "Kit Inventory"
- **Headers**: Bold, white text on dark blue background
- **Formatting**:
  - Kit rows: Bold with light blue background
  - SubKit rows: Normal formatting, indented
  - Frozen header row for easy scrolling

## Security Features

- JWT authentication required
- Error messages don't expose sensitive data
- All inputs safely handled

## Notes

- SubKits are displayed as nested/indented under their parent Kit
- SubKit count column is empty for SubKit rows
- All descriptions and names are lowercase (as per schema)
- Remaining quantity is never negative (capped at 0)
- Excel file is streamed directly to response (no intermediate storage)

## Use Cases

- Inventory management and tracking
- Stock reconciliation
- Distribution reports
- Planning kit orders
- Monitoring kit usage across courses
