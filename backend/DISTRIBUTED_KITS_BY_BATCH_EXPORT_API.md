# Export Distributed Kits by Session Year and Batch - API Documentation

## Overview
This API endpoint allows you to export an Excel file containing all distributed kits and subkits for students in a specific session year and batch.

## Endpoint Details

**URL:** `/api/kit/export-distributed-kits-by-session-and-batch`  
**Method:** `GET`  
**Authentication:** Required (JWT Token via `verifyToken` middleware)

## Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sessionYear` | String | Yes | The session year to filter students (e.g., "2024-2025") |
| `batch` | String | Yes | The batch name to filter students (e.g., "A", "B", "MORNING") |

## Request Example

```http
GET /api/kit/export-distributed-kits-by-session-and-batch?sessionYear=2024-2025&batch=A
Authorization: Bearer <your-jwt-token>
```

## Response

### Success Response (200 OK)
- **Content-Type:** `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- **Content-Disposition:** `attachment; filename="Distributed_Kits_2024-2025_A_2026-02-04.xlsx"`
- **Body:** Excel file download

### Error Responses

#### 400 Bad Request
```json
{
  "success": false,
  "message": "sessionYear is required"
}
```
or
```json
{
  "success": false,
  "message": "batch is required"
}
```

#### 404 Not Found
```json
{
  "success": false,
  "message": "No students found in session 2024-2025 and batch A with distributed kits"
}
```

#### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Failed to export distributed kits",
  "error": "Error details here"
}
```

## Excel File Structure

The exported Excel file contains the following columns:

| Column | Description |
|--------|-------------|
| Roll No | Student's roll number |
| Student Name | Student's full name |
| Mobile | Student's mobile number |
| Course | Student's course |
| Batch | Student's batch |
| Kit Name | Name of the distributed kit |
| Kit Qty | Quantity of the kit distributed |
| Kit Date | Date when the kit was distributed (IST format) |
| SubKit Name | Name of the subkit (indented with └─ for visual hierarchy) |
| SubKit Qty | Quantity of the subkit distributed |
| SubKit Date | Date when the subkit was distributed (IST format) |

### Excel Formatting Features
- **Header Row:** Bold, white text on dark blue background (#4472C4)
- **Kit Rows:** Bold text with light blue background (#E8F4F8)
- **SubKit Rows:** Regular text with indented subkit names
- **Frozen Header:** First row is frozen for easy scrolling
- **Auto-sized Columns:** Optimized column widths for readability

## Data Structure

For each student with distributed kits:
1. **Main Kit Entry:** Shows the parent kit details with student information
2. **SubKit Entries:** Shows each subkit under the parent kit (if any)

Example structure:
```
Roll No | Student Name | Kit Name      | Kit Qty | SubKit Name        | SubKit Qty
--------|--------------|---------------|---------|--------------------|-----------
101     | John Doe     | Physics Kit   | 1       |                    |
101     | John Doe     | Physics Kit   | 1       | └─ Lab Manual      | 1
101     | John Doe     | Physics Kit   | 1       | └─ Safety Goggles  | 1
102     | Jane Smith   | Chemistry Kit | 1       |                    |
102     | Jane Smith   | Chemistry Kit | 1       | └─ Test Tubes      | 5
```

## Implementation Details

### Controller Function
**File:** `src/controller/KitController.js`  
**Function:** `exportDistributedKitsBySessionAndBatch`

### Route
**File:** `src/router/kitRoutes.js`  
**Route:** `/export-distributed-kits-by-session-and-batch`

### Database Queries
1. Fetches students matching:
   - `sessionYear` (exact match)
   - `batch` (case-insensitive, converted to uppercase)
   - Has at least one kit distributed (`kits` array is not empty)

2. Populates:
   - `kits._id` → Kit details (name, description, totalQty)
   - `kits.SUBKITS._id` → SubKit details (name, totalQty)

### Date Formatting
All dates are formatted in IST (Indian Standard Time, UTC+5:30) using the `formatDateIST` helper function.

## Usage Example

### Using cURL
```bash
curl -X GET "http://localhost:3000/api/kit/export-distributed-kits-by-session-and-batch?sessionYear=2024-2025&batch=A" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output distributed_kits.xlsx
```

### Using JavaScript (Fetch API)
```javascript
const sessionYear = '2024-2025';
const batch = 'A';

fetch(`/api/kit/export-distributed-kits-by-session-and-batch?sessionYear=${sessionYear}&batch=${batch}`, {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`
  }
})
.then(response => response.blob())
.then(blob => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Distributed_Kits_${sessionYear}_${batch}.xlsx`;
  a.click();
});
```

## Notes
- The batch parameter is automatically converted to uppercase for consistency
- Special characters in the batch name are replaced with underscores in the filename
- The Excel file includes all kits distributed to students, not just a specific kit type
- Students without any distributed kits are excluded from the export
