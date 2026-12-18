import apiClient from "./config";

// Fetch employee details by employee ID
export const getEmployeeDetailsByEmpId = async (empId) => {
  try {
    const response = await apiClient.get(
      `/api/user-roles/get-emp-details-by-emp-id/${empId}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching employee details:", error);
    throw error;
  }
};

// Update employee basic details (username, designation, reportingManager, email, phone, emp_id)
export const updateBasicDetails = async (data) => {
  try {
    const response = await apiClient.put(
      "/api/user-roles/update-basic-details",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating basic details:", error);
    throw error;
  }
};

// Update employee profile image
export const updateEmployeeImage = async (data) => {
  try {
    const response = await apiClient.put(
      "/api/user-roles/update-emp-image",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating employee image:", error);
    throw error;
  }
};

// Add or Delete employee document
export const addOrDeleteEmployeeDocument = async (data) => {
  try {
    const response = await apiClient.put(
      "/api/user-roles/delete-employee-document",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error adding/deleting employee document:", error);
    throw error;
  }
};

// Update bank details
export const updateBankDetails = async (data) => {
  try {
    const response = await apiClient.put(
      "/api/user-roles/update-bank-details",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating bank details:", error);
    throw error;
  }
};

// Update leaves and week offs
export const updateLeavesAndWeekoffs = async (data) => {
  try {
    const response = await apiClient.put(
      "/api/user-roles/update-leaves-and-weekoffs",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating leaves and weekoffs:", error);
    throw error;
  }
};

// Update shift details
export const updateShiftDetails = async (data) => {
  try {
    const response = await apiClient.put(
      "/api/user-roles/update-shift-details",
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating shift details:", error);
    throw error;
  }
};
