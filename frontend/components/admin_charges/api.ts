// Sample API functions for administrative charges
// Replace these with your actual backend API calls

interface AdminChargeRecord {
  _id: string;
  rollNo: number;
  qrCodeNumber: string;
  name: string;
  mobileNumber: string;
  course: string;
  paymentStatus: "PENDING_CONFIRMATION" | "PAID" | "FAILED";
  chargedFor?: string;
  address?: string;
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
      IGST?: number;
      TAXABLE_VALUE: number;
    };
  };
  dateAndTimeIST: string;
}

interface AdminChargesResponse {
  data: AdminChargeRecord[];
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  success: boolean;
}

interface FilterState {
  rollNo: string;
  startDate: string;
  endDate: string;
}

// Fetch paginated administrative charges with filters
export const fetchAdminCharges = async (
  page: number = 1,
  limit: number = 10,
  filters: FilterState,
): Promise<AdminChargesResponse> => {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  // Add filters to query params if provided
  if (filters.rollNo) {
    queryParams.append("rollNo", filters.rollNo);
  }
  if (filters.startDate) {
    queryParams.append("startDate", filters.startDate);
  }
  if (filters.endDate) {
    queryParams.append("endDate", filters.endDate);
  }

  const response = await fetch(`/api/admin-charges?${queryParams.toString()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch administrative charges");
  }

  return response.json();
};

// Add new administrative charge payment
export const addAdminChargePayment = async (payload: {
  rollNo: number;
  amount: number;
  email: string;
  mode: string;
  UTR?: string;
  chargedFor: string;
}): Promise<{
  success: boolean;
  message: string;
  data?: AdminChargeRecord;
}> => {
  const response = await fetch("/api/admin-charges", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to add payment");
  }

  return response.json();
};

// Update existing administrative charge payment
export const updateAdminChargePayment = async (payload: {
  qrCodeNumber: string;
  email: string;
  amount: number;
  mode: string;
  UTR?: string;
  chargedFor: string;
}): Promise<{
  success: boolean;
  message: string;
  data?: AdminChargeRecord;
}> => {
  const response = await fetch(`/api/admin-charges/${payload.qrCodeNumber}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: payload.email,
      amount: payload.amount,
      mode: payload.mode,
      UTR: payload.UTR,
      chargedFor: payload.chargedFor,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Failed to update payment");
  }

  return response.json();
};

// Export types for use in components
export type { AdminChargeRecord, AdminChargesResponse, FilterState };
