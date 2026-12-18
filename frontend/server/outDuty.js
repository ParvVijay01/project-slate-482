import apiClient from "./config";

/**
 * Add a new Out Duty application
 * POST /api/user-roles/out-duty/add-out-duty
 */
export const addOutDuty = async (data) => {
  try {
    const response = await apiClient.post(
      "/api/user-roles/out-duty/add-out-duty",
      data
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get Out Duties of employee by emp_id with filters & pagination
 * GET /api/user-roles/out-duty/get-out-duties-by-emp-id/:emp_id
 */
export const getOutDutiesByEmpId = async (empId, params = {}) => {
  try {
    const response = await apiClient.get(
      `/api/user-roles/out-duty/get-out-duties-by-emp-id/${empId}`,
      { params }
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update Out Duty Status (PENDING -> APPROVED / REJECTED)
 * PUT /api/user-roles/out-duty/update-out-duty-status/:id
 */
export const updateOutDutyStatus = async (id, data) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/out-duty/update-out-duty-status/${id}`,
      data
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update Out Duty Expense Status (PENDING -> APPROVED / REJECTED)
 * PUT /api/user-roles/out-duty/update-out-duty-expense-expense_status/:id
 */
export const updateOutDutyExpenseStatus = async (id, data) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/out-duty/update-out-duty-expense-expense_status/${id}`,
      data
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
