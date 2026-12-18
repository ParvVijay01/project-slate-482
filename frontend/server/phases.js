import apiClient from "./config";

/**
 * Create a new phase
 */
export const createPhase = async (data) => {
  try {
    const response = await apiClient.post("/api/phases/create", data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get all phases (optional course filter via query param)
 */
export const getAllPhases = async (courseId) => {
  try {
    const url = courseId
      ? `/api/phases/get-all?course=${courseId}`
      : "/api/phases/get-all";
    const response = await apiClient.get(url);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get phase by ID
 */
export const getPhaseById = async (id) => {
  try {
    const response = await apiClient.get(`/api/phases/get/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update phase
 */
export const updatePhase = async (id, data) => {
  try {
    const response = await apiClient.put(`/api/phases/update/${id}`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Delete phase
 */
export const deletePhase = async (id) => {
  try {
    const response = await apiClient.delete(`/api/phases/delete/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};
