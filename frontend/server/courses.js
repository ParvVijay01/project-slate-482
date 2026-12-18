import apiClient from "./config";

/**
 * Create a new course
 */
export const createCourse = async (data) => {
  try {
    const response = await apiClient.post("/api/courses/create", data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get all courses
 */
export const getAllCourses = async () => {
  try {
    const response = await apiClient.get("/api/courses/get-all");
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Get course by ID
 */
export const getCourseById = async (id) => {
  try {
    const response = await apiClient.get(`/api/courses/get/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Update course
 */
export const updateCourse = async (id, data) => {
  try {
    const response = await apiClient.put(`/api/courses/update/${id}`, data);
    return response.data;
  } catch (error) {
    throw error;
  }
};

/**
 * Delete course
 */
export const deleteCourse = async (id) => {
  try {
    const response = await apiClient.delete(`/api/courses/delete/${id}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};
