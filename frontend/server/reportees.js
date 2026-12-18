import apiClient from "./config";

export const getMyReportees = async (emp_id) => {
  try {
    const response = await apiClient.get(
      `/api/user-roles/get-all-my-reportees/${emp_id}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateLeavesAndWeekoffs = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/update-leaves-and-weekoffs`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateShiftStart = async (data) => {
  try {
    const response = await apiClient.post(`/api/shift-change/upsert`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateShift = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/shift-change/update-shift`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getShiftsByEmpId = async (empId) => {
  try {
    const response = await apiClient.get(`/api/shift-change/emp/${empId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deleteShift = async (id) => {
  try {
    const response = await apiClient.delete(
      `/api/shift-change/delete-shift/${id}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getEmployeeAttendanceReport = async (
  employeeId,
  startDate,
  endDate,
) => {
  try {
    const response = await apiClient.get(
      `/api/attendance/get-employee-attendance-report`,
      {
        params: {
          employeeId,
          startDate,
          endDate,
        },
      },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getReporteesAndSelfLeaves = async (filters = {}) => {
  try {
    const response = await apiClient.get(`/api/user-roles/get-leaves`, {
      params: filters,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const createSelfLeave = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/user-roles/create-leave-form`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateReporteeLeaveApplication = async (id, data) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/update-leave-application/${id}`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const rejectLeaveApplication = async (id, data = {}) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/reject-approved-leave/${id}`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getMissPunchData = async (empId, filters = {}) => {
  try {
    const response = await apiClient.get(
      `/api/user-roles/get-employee-mispunch-data/${empId}`,
      {
        params: filters,
      },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const addMissPunch = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/user-roles/mispunch/add-mispunch`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateMissPunch = async (id, data) => {
  try {
    const response = await apiClient.put(
      `/api/user-roles/mispunch/update-mispunch/${id}`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const regularizeAttendance = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/emp-attendance/regularize-attendance`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const regularizeAttendanceV2 = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/emp-attendance/regularize-attendance/v2`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getTeamAttendanceByReportingManager = async (
  managerId,
  startDate,
  endDate,
) => {
  try {
    const response = await apiClient.get(
      `/api/attendance/get-team-attendance-by-reporting-manager`,
      {
        params: { managerId, startDate, endDate },
      },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
