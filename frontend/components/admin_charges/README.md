# Administrative Charges Component

A comprehensive React component for managing administrative charges with pagination, filtering, and payment management functionality.

## Features

✅ **Paginated Data Table** - Server-side pagination with navigation controls  
✅ **Advanced Filtering** - Filter by roll number, date range  
✅ **Payment Management** - Add new payments and update existing ones  
✅ **Responsive Design** - Works on desktop and mobile devices  
✅ **Real-time Updates** - Automatic data refresh after operations  
✅ **Toast Notifications** - Success/error feedback  
✅ **Redux Integration** - Automatic email injection from auth state

## Components

### Main Component

- `AdminChargesTable` - Main table component with all functionality

### Modal Components

- `AddPaymentModal` - Modal for adding new payments
- `UpdatePaymentModal` - Modal for updating existing payment details

### API Functions

- `fetchAdminCharges()` - Get paginated records with filters
- `addAdminChargePayment()` - Add new payment record
- `updateAdminChargePayment()` - Update existing payment

## Usage

### Basic Implementation

```tsx
import { AdminChargesTable } from "@/components/admin_charges";

export default function AdminChargesPage() {
  return (
    <div className="container mx-auto py-6">
      <AdminChargesTable />
    </div>
  );
}
```

### Required Redux Store

Ensure your Redux store has the following auth state structure:

```tsx
// Redux state structure needed
interface AuthState {
  email: string;
  role: string; // Used to show/hide certain features for SUB_ACCOUNTS
}
```

## API Integration

Replace the placeholder API functions in `api.ts` with your actual backend endpoints:

### 1. Fetch Administrative Charges

```
GET /api/admin-charges?page={page}&limit={limit}&rollNo={rollNo}&startDate={startDate}&endDate={endDate}
```

**Response:**

```json
{
  "data": AdminChargeRecord[],
  "currentPage": number,
  "totalPages": number,
  "totalRecords": number,
  "success": boolean
}
```

### 2. Add Payment

```
POST /api/admin-charges
```

**Payload:**

```json
{
  "rollNo": number,
  "amount": number,
  "email": string,
  "mode": string,
  "UTR"?: string
}
```

### 3. Update Payment

```
PUT /api/admin-charges/{qrCodeNumber}
```

**Payload:**

```json
{
  "email": string,
  "amount": number,
  "mode": string,
  "UTR"?: string
}
```

## Data Schema

### AdminChargeRecord Interface

```tsx
interface AdminChargeRecord {
  _id: string;
  rollNo: number;
  qrCodeNumber: string;
  name: string;
  mobileNumber: string;
  course: string;
  paymentStatus: "PENDING_CONFIRMATION" | "PAID" | "FAILED";
  payment: {
    amount: number;
    mode: string;
    dateOfReceipt: string;
    receiptNumber: string;
    UTR?: string;
    updatedBy: string;
    GST_INFO: {
      CGST: number;
      SGST: number;
      TAXABLE_VALUE: number;
    };
  };
  dateAndTimeIST: string;
}
```

## Payment Modes

The component supports the following payment modes:

- `OFFLINE` - Cash/offline payments (no UTR required)
- `ONLINE/UPI` - UPI payments (UTR required)
- `ONLINE/RTGS` - RTGS transfers (UTR required)
- `ONLINE/CARD` - Card payments (UTR required)
- `ONLINE/CHEQUE` - Digital cheque (UTR required)

## Filter Behavior

### Initial Load

- Automatically loads **today's data only**
- Date range: `startDate = today (00:00)` to `endDate = today (23:59)`

### Filter Options

1. **Roll Number Only** - Search specific student
2. **Date Range Only** - Filter by date period
3. **Both** - Combination search
4. **Reset** - Returns to today's data

## Pagination

- **Server-side pagination** with configurable page size (default: 10)
- Navigation: Previous/Next buttons + direct page jump
- Displays: `current page / total pages`
- Shows total record count

## Table Columns

| Column        | Description           |
| ------------- | --------------------- |
| Roll No       | Student roll number   |
| QR Code       | QR code identifier    |
| Name          | Student name          |
| Mobile        | Contact number        |
| Course        | Course name           |
| Status        | Payment status badge  |
| Amount        | Payment amount (₹)    |
| Mode          | Payment method        |
| Receipt No    | Receipt number        |
| UTR           | Transaction reference |
| CGST          | Central GST amount    |
| SGST          | State GST amount      |
| Taxable Value | Base taxable amount   |
| Date (IST)    | Payment date in IST   |
| Actions       | Update/View buttons   |

## Validation Rules

### Add Payment Modal

- Roll number: Required, must be valid number
- Amount: Required, must be > 0
- Mode: Required selection
- UTR: Required only for ONLINE modes

### Update Payment Modal

- Amount: Required, must be > 0
- Mode: Required selection
- UTR: Required only for ONLINE modes

## Styling

The component uses Tailwind CSS with shadcn/ui components:

- Responsive design with proper mobile breakpoints
- Consistent color scheme (blue primary, status-based badges)
- Loading states with spinners
- Hover effects and transitions

## Dependencies

Required packages:

```json
{
  "react-hot-toast": "Toast notifications",
  "react-redux": "Redux state management",
  "@reduxjs/toolkit": "Redux toolkit",
  "lucide-react": "Icon components",
  "react-spinners": "Loading spinners",
  "shadcn/ui": "UI components (Button, Input, Select, Table, Badge, Dialog)"
}
```

## File Structure

```
components/admin_charges/
├── AdministrativeCharges.tsx    # Main table component
├── AddPaymentModal.tsx          # Add payment modal
├── UpdatePaymentModal.tsx       # Update payment modal
├── api.ts                       # API functions & types
└── index.ts                     # Component exports
```

## Error Handling

- Network errors show toast notifications
- Form validation prevents invalid submissions
- Loading states prevent duplicate operations
- Graceful fallbacks for missing data

## Accessibility

- Proper ARIA labels on form controls
- Keyboard navigation support
- Screen reader compatible table structure
- Focus management in modals

## Performance

- Server-side pagination reduces initial load
- Debounced search to prevent excessive API calls
- Optimistic UI updates where appropriate
- Efficient re-renders with proper state management
