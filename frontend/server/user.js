import apiClient from "./config";

// Fetch users by role
export const getUsersByRole = async (role) => {
  try {
    const response = await apiClient.get(`/api/user-roles/get-users/${role}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching users:", error);
    throw error;
  }
};

// Update user details
export const updateUser = async (userId, userData) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/update-user/${userId}`,
      userData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating user:", error);
    throw error;
  }
};

// Update user password
export const updateUserPassword = async (userId, passwordData) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/update-user-password/${userId}`,
      passwordData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating password:", error);
    throw error;
  }
};

// Delete user
export const deleteUser = async (userId) => {
  try {
    const response = await apiClient.delete(
      `/api/user-roles/delete-user/${userId}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting user:", error);
    throw error;
  }
};

// Get all users for reporting manager dropdown
export const getUsersForReportingManager = async () => {
  try {
    const response = await apiClient.get(
      "/api/user-roles/get-users-for-reporting-manager",
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching users for reporting manager:", error);
    throw error;
  }
};
// Create employee (full employee with documents, shift details, etc.)
export const createEmployee = async (employeeData) => {
  try {
    const response = await apiClient.post(
      "/api/user-roles/create-employee",
      employeeData,
    );
    return response.data;
  } catch (error) {
    console.error("Error creating employee:", error);
    throw error;
  }
};

// Upload document image (Aadhaar, PAN, etc.)
export const uploadDocImage = async (imageFile, filetype, emp_id) => {
  try {
    const formData = new FormData();
    formData.append("image", imageFile);
    formData.append("filetype", filetype);
    formData.append("emp_id", emp_id);

    const response = await apiClient.post(
      "/api/student/upload-doc-image",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading document image:", error);
    throw error;
  }
};

// Fetch leave applications with optional filters
export const getLeaves = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.user) params.append("user", filters.user);
    if (filters.leaveTiming) params.append("leaveTiming", filters.leaveTiming);
    if (filters.leaveStatus) params.append("leaveStatus", filters.leaveStatus);
    if (filters.LEAVE_FLAG) params.append("LEAVE_FLAG", filters.LEAVE_FLAG);
    if (filters.startDate) params.append("startDate", filters.startDate);
    if (filters.endDate) params.append("endDate", filters.endDate);

    const url = `/api/user-roles/get-leaves${
      params.toString() ? `?${params.toString()}` : ""
    }`;
    const response = await apiClient.get(url);
    return response.data?.data ?? [];
  } catch (error) {
    console.error("Error fetching leave applications:", error);
    throw error;
  }
};

// Update leave application status (APPROVED / REJECTED)
export const updateLeaveApplication = async (
  leaveId,
  status,
  leaveApprovedBy,
  leaveSanctionReason,
) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/update-leave-application/${leaveId}`,
      { leaveStatus: status, leaveApprovedBy, leaveSanctionReason },
    );
    return response.data?.data;
  } catch (error) {
    console.error("Error updating leave application:", error);
    throw error;
  }
};

// Fetch all employee attendance reports
export const getEmpAttendanceReports = async (startDate, endDate) => {
  try {
    const params = new URLSearchParams();
    if (startDate) params.append("start_date", startDate);
    if (endDate) params.append("end_date", endDate);
    const url = `/api/user-roles/get-all-emp-attendance-reports${params.toString() ? `?${params.toString()}` : ""}`;
    const response = await apiClient.get(url);
    return response.data;
  } catch (error) {
    console.error("Error fetching employee attendance reports:", error);
    throw error;
  }
};

// Download irregular employee attendance report as an Excel file
export const exportIrregularAttendanceExcel = async (
  startDate,
  endDate,
  status,
) => {
  try {
    const response = await apiClient.get(
      `/api/emp-attendance/export/excel?startDate=${startDate}&endDate=${endDate}&status=${status}`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error exporting irregular attendance excel:", error);
    throw error;
  }
};

// Download attendance regularization report as an Excel file
export const exportRegularizationAttendanceExcel = async (
  startDate,
  endDate,
) => {
  try {
    const response = await apiClient.get(
      `/api/emp-attendance/regularization/export/excel?startDate=${startDate}&endDate=${endDate}`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error exporting regularization attendance excel:", error);
    throw error;
  }
};

// Fetch all employees
export const getAllEmployees = async () => {
  try {
    const response = await apiClient.get("/api/user-roles/get-all-employees");
    return response.data?.data ?? [];
  } catch (error) {
    console.error("Error fetching all employees:", error);
    throw error;
  }
};
