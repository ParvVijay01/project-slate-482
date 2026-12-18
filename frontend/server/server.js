import apiClient from "./config";

export const verfyToken = async () => {
  const response = await apiClient.post("/api/auth/verify-token");
  return response.data;
};

export const logout = async () => {
  const response = await apiClient.post("/api/auth/logout");
  return response.data;
};

export const sendDataToPromter = async (data) => {
  const response = await apiClient.post("/api/auth/send-promter-data", data);
  return response.data;
};

// Kits api
export const getAllKits = async () => {
  try {
    const response = await apiClient.get("/api/kit/get-all-kits");
    return response.data;
  } catch (error) {
    console.error("Error fetching kits:", error);
    throw new Error("Error fetching kits");
  }
};
export const getAllKitsNoModule = async () => {
  try {
    const response = await apiClient.get(
      "/api/kit/v2/hoodie-and-tshirt/get-all-kits",
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching kits:", error);
    throw new Error("Error fetching kits");
  }
};
export const getAllKitsForSetCreation = async () => {
  try {
    const response = await apiClient.get(
      "/api/kit/v2/get-all-kits-for-set-creation",
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching kits:", error);
    throw new Error("Error fetching kits");
  }
};
export const createKitSet = async (set) => {
  try {
    const response = await apiClient.post("/api/kit/v2/create-set", set);
    return response.data;
  } catch (error) {
    console.error("Error fetching kits:", error);
    throw new Error("Error fetching kits");
  }
};
export const getAllKitsWithNoSubkits = async () => {
  try {
    const response = await apiClient.get(
      "/api/kit/v2/get-all-kits-with-no-subkits",
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching kits:", error);
    throw new Error("Error fetching kits");
  }
};

export const createKit = async (kitData) => {
  try {
    const response = await apiClient.post("/api/kit/create-kit", kitData);
    return response.data;
  } catch (error) {
    console.error("Error creating kit:", error);
    throw error;
  }
};

export const deleteKit = async (kitId) => {
  try {
    // Standard REST pattern - DELETE /api/kit/:id
    const response = await apiClient.delete(
      `/api/kit/delete-kit-by-id/${kitId}`,
    );
    // console.log(response);
    return response.data;
  } catch (error) {
    console.error("Error deleting kit:", error);
    console.error("Attempted URL:", `/api/kit/delete-kit-by-id/${kitId}`);
    throw new Error("Error deleting kit");
  }
};
export const manageSubkits = async (kits) => {
  try {
    // Standard REST pattern - DELETE /api/kit/:id
    // console.log(kits);

    const response = await apiClient.post(`/api/kit/manage-subkits`, kits);
    // console.log(response);
    return response.data;
  } catch (error) {
    console.error("Error deleting kit:", error);
    // console.error("Attempted URL:", `/api/kit/delete-kit-by-id/${kitId}`);
    throw new Error("Error deleting kit");
  }
};
export const deleteSubKit = async (id) => {
  try {
    // Standard REST pattern - DELETE /api/kit/:id
    const response = await apiClient.delete(`/api/kit/delete-subkits/${id}`);
    // console.log(response);
    return response.data;
  } catch (error) {
    console.error("Error deleting kit:", error);
    // console.error("Attempted URL:", `/api/kit/delete-kit-by-id/${kitId}`);
    throw new Error("Error deleting kit");
  }
};
export const updateSubkit = async (object) => {
  // console.log(object);

  try {
    // Standard REST pattern - DELETE /api/kit/:id
    const response = await apiClient.put(
      `/api/kit/update-subkits/${object.kitId}`,
      object.data,
    );
    console.log(response);
    return response.data;
  } catch (error) {
    console.error("Error deleting kit:", error);
    throw new Error("Error deleting kit");
  }
};

export const updateKitById = async (obj) => {
  try {
    const response = await apiClient.put(
      `/api/kit/update-kit-by-id/${obj.kitId}`,
      obj.data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating kit:", error);
    console.error("Attempted URL:", `/api/kit/update-kit-by-id/${obj.kitId}`);
    throw new Error("Error updating kit");
  }
};

export const updateKitByIdUpdated = async (obj, id) => {
  try {
    console.log(id);

    const response = await apiClient.put(
      `/api/kit/update-kit-by-id/${id}`,
      obj,
    );
    return response.data;
  } catch (error) {
    // console.error("Error updating kit:", error);
    // console.error("Attempted URL:", `/api/kit/update-kit-by-id/${id}`);
    throw new Error("Error updating kit");
  }
};

export const returnKit = async ({ rollNo, kitId }) => {
  try {
    const response = await apiClient.post("/api/kit/v2/return-kit", {
      rollNo,
      kitId,
    });
    return response.data;
  } catch (error) {
    console.error("Error returning kit:", error);
    throw error;
  }
};

export const updateSetQuantity = async ({ setCode, quantity }) => {
  try {
    const response = await apiClient.post("/api/kit/v2/update-set-quantity", {
      setCode,
      quantity,
    });
    return response.data;
  } catch (error) {
    console.error("Error updating set quantity:", error);
    throw error;
  }
};

export const getKitLogEntries = async ({
  startDate,
  endDate,
  page = 1,
  limit = 10,
  kitName = "ALL",
}) => {
  try {
    const params = { startDate, endDate, page, limit };
    if (kitName && kitName !== "ALL") {
      params.kitName = kitName;
    }
    const response = await apiClient.get("/api/kit/V2/kit-log-entries", {
      params,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching kit log entries:", error);
    throw error;
  }
};

export const exportKitLogEntries = async ({ startDate, endDate }) => {
  try {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    const response = await apiClient.get("/api/kit/V2/export-kit-log-entries", {
      params,
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    console.error("Error exporting kit log entries:", error);
    if (error.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        throw new Error(parsed.message || "Failed to export kit log entries");
      } catch {
        throw new Error("Failed to export kit log entries");
      }
    }
    throw error;
  }
};
// Export inventory stock details
export const exportInventoryStock = async () => {
  try {
    const response = await apiClient.get("/api/kit/export-inventory", {
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    console.error("Error exporting inventory:", error);

    // Handle specific error messages
    if (error.response?.data) {
      // If the error response is a blob, try to parse it
      if (error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const errorData = JSON.parse(text);
          throw new Error(errorData.message || "Failed to export inventory");
        } catch (parseError) {
          throw new Error("Failed to export inventory");
        }
      }
    }

    throw error.message ? error : new Error("Failed to export inventory");
  }
};

// Export extra kit assignments by date range
export const exportExtraAssignments = async (startDate, endDate) => {
  try {
    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) {
      throw new Error("Start date must be before or equal to end date");
    }

    const response = await apiClient.get("/api/kit/export-extra-assignments", {
      params: {
        startDate,
        endDate,
      },
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    console.error("Error exporting extra assignments:", error);

    // Handle specific error messages
    if (error.response?.data) {
      // If the error response is a blob, try to parse it
      if (error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const errorData = JSON.parse(text);
          throw new Error(
            errorData.message || "Failed to export extra assignments",
          );
        } catch (parseError) {
          throw new Error("Failed to export extra assignments");
        }
      }
    }

    throw error.message
      ? error
      : new Error("Failed to export extra assignments");
  }
};

export const deleteExtraAssignment = async (assignmentId, restock) => {
  try {
    const response = await apiClient.delete(
      `/api/kit/delete-extra-assignment/${assignmentId}`,
      {
        params: {
          restock,
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting extra assignment:", error);
    throw error?.response?.data?.message
      ? new Error(error.response.data.message)
      : new Error("Failed to delete extra assignment");
  }
};

// Get extra assignment totals by kit/subkit
export const getExtraAssignmentTotals = async () => {
  try {
    const response = await apiClient.get(`/api/kit/extra-assignment-totals`);
    return response.data;
  } catch (error) {
    console.error("Error fetching extra assignment totals:", error);
    throw error;
  }
};

// Export extra assignments for a specific kit (by kitId)
export const exportExtraAssignmentsByKit = async (kitId) => {
  try {
    const response = await apiClient.get(
      `/api/kit/export-extra-assignments-by-kit/${kitId}`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error exporting extra assignments by kit:", error);
    throw error;
  }
};

// Export kit demand logs by date range
export const exportDemandLogs = async (startDate, endDate) => {
  try {
    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) {
      throw new Error("Start date must be before or equal to end date");
    }

    const response = await apiClient.get("/api/kit/export-demand-logs", {
      params: {
        startDate,
        endDate,
      },
      responseType: "blob",
    });
    return response.data;
  } catch (error) {
    console.error("Error exporting demand logs:", error);

    // Handle specific error messages
    if (error.response?.data) {
      // If the error response is a blob, try to parse it
      if (error.response.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const errorData = JSON.parse(text);
          throw new Error(errorData.message || "Failed to export demand logs");
        } catch (parseError) {
          throw new Error("Failed to export demand logs");
        }
      }
    }

    throw error.message ? error : new Error("Failed to export demand logs");
  }
};

// Fee management APIs
export const updateFeesByDiscount = async (feeData, email) => {
  try {
    const response = await apiClient.put(
      `/api/fee/update-final-fees-by-discount?email=${encodeURIComponent(
        email,
      )}`,
      feeData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating fees by discount:", error);
    throw error;
  }
};

export const getStudentAddress = async (rollNo) => {
  try {
    const response = await apiClient.get(
      `/api/fee/get-student-address/${rollNo}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching student address:", error);
    throw error;
  }
};

// User authentication APIs
export const loginUser = async (credentials) => {
  try {
    const response = await apiClient.post("/api/auth/login", credentials);
    return response.data;
  } catch (error) {
    // console.error("Error logging in:", error?.response?.data?.message || "Error in logging in");
    throw error;
  }
};
// Verify OTP for admin login
// Student APIs
export const createStudent = async (studentData) => {
  try {
    const response = await apiClient.post(
      "/api/student/create-student",
      studentData,
    );
    return response.data;
  } catch (error) {
    console.error("Error creating student:", error);
    throw error;
  }
};

export const uploadStudentImage = async (formData) => {
  try {
    // console.log("Image data:", formData);
    const response = await apiClient.post(
      "/api/student/upload-image",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading student image:", error);
    throw new Error("Error uploading student image");
  }
};

export const getAllStudents = async (params) => {
  try {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append("page", params.page.toString());
    if (params.limit) queryParams.append("limit", params.limit.toString());
    const url = `/api/student/get-all-students${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    const response = await apiClient.get(url);
    return response.data;
  } catch (error) {
    console.error("Error fetching students:", error);
  }
};

export const searchStudentsByName = async (name, page = 1, limit = 25) => {
  try {
    const response = await apiClient.post("/api/student/search-by-name", {
      name,
      page,
      limit,
    });
    return response.data;
  } catch (error) {
    console.error("Error searching students by name:", error);
    throw new Error("Error searching students by name");
  }
};

export const searchStudentsByFatherName = async (
  fatherName,
  page = 1,
  limit = 25,
) => {
  try {
    const response = await apiClient.post(
      "/api/student/search-by-father-name",
      {
        fatherName,
        page,
        limit,
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error searching students by father name:", error);
    throw new Error("Error searching students by father name");
  }
};

export const searchStudentsByParentContact = async (
  parentContact,
  page = 1,
  limit = 25,
) => {
  try {
    const response = await apiClient.post(
      "/api/student/search-by-parent-contact",
      {
        parentContact,
        page,
        limit,
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error searching students by parent contact:", error);
    throw new Error("Error searching students by parent contact");
  }
};

export const findParentByEmail = async (email) => {
  try {
    const response = await apiClient.get(
      `/api/student/find-parent-by-email/${email}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error finding parent by email:", error);
    throw new Error("Error finding parent by email");
  }
};

export const updateStudent = async (studentData) => {
  try {
    const response = await apiClient.put(
      `/api/student/update-student/${studentData.id}`,
      studentData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating student:", error);
    throw new Error("Error updating student");
  }
};

export const getStudentsWithIncompleteKit = async (batchId) => {
  try {
    const response = await apiClient.get(
      `/api/student/incomplete-kit/${batchId}`,
    );
    if (response.status === 200) return response.data;
    else throw new Error("Failed to fetch students with incomplete kit");
  } catch (error) {
    console.error("Error fetching students with incomplete kit:", error);
    throw new Error("Error fetching students with incomplete kit");
  }
};

export const updateStudentKit = async (studentId, kitItems) => {
  try {
    const response = await apiClient.put(
      `/api/student/update-student-kit/${studentId}`,
      kitItems,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating student kit:", error);
    throw new Error("Error updating student kit");
  }
};

export const updateStudentBatch = async (studentId, newBatchId) => {
  try {
    const response = await apiClient.put(`/api/student/update-student-batch`, {
      studentId: studentId,
      newBatchId: newBatchId,
    });
    return response.data;
  } catch (error) {
    console.error("Error updating student batch:", error);
    throw new Error("Error updating student batch");
  }
};

export const searchStudent = async (searchTerm) => {
  try {
    const response = await apiClient.get(
      `/api/student/search-students?query=${searchTerm}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error searching student:", error);
    throw new Error("Error searching student");
  }
};

export const searchTestScore = async (searchTerm) => {
  try {
    const response = await apiClient.get(
      `/api/test-score/search-test-scores?query=${searchTerm}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error searching test scores:", error);
    throw new Error("Error searching test scores");
  }
};

export const deleteStudentByRollNumber = async (rollNumber) => {
  try {
    const response = await apiClient.delete(
      `/api/student/delete-student/${rollNumber}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting student by roll number:", error);
    throw new Error("Error deleting student by roll number");
  }
};

// Bulk upload APIs
export const bulkUploadStudents = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-bulk-students",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading students file:", error);
    // Extract error message from response if available
    if (error.response && error.response.data) {
      if (error.response.data.error === "Roll number already exists.") {
        throw new Error(
          "Roll number already exists. Please use unique roll numbers.",
        );
      } else if (error.response.data.error) {
        throw new Error(error.response.data.error);
      } else if (error.response.data.message) {
        throw new Error(error.response.data.message);
      }
    }
    throw new Error(
      "Error uploading students. Please check your file and try again.",
    );
  }
};

export async function bulkUploadTestReports(formData) {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-test-scores",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading test reports file:", error);
    throw new Error("Error uploading test reports file");
  }
}

export const bulkUploadExamDetailedAnalysis = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-bulk-exam-detailed-analysis",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading detailed analysis file:", error);
    if (error.response && error.response.data) {
      if (error.response.data.error) {
        throw new Error(error.response.data.error);
      } else if (error.response.data.message) {
        throw new Error(error.response.data.message);
      }
    }
    throw new Error("Error uploading detailed analysis file");
  }
};

export const getAllTestScores = async (page, limit) => {
  try {
    const response = await apiClient.get(
      `/api/test-score/get-all-test-scores?page=${page}&limit=${limit}`,
    );
    console.log("Fetched test scores:", response.data);
    return response.data;
  } catch (error) {
    console.error("Error fetching test scores:", error);
    throw new Error("Error fetching test scores");
  }
};

// Get distinct test names with pagination
export const getDistinctTestNames = async (page = 1, limit = 10) => {
  try {
    const response = await apiClient.get(
      `/api/test-score/get-distinct-test-names?page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching distinct test names:", error);
    throw error;
  }
};

// Get tests by name with pagination
/**
 * Fetch tests by test name with optional pagination and absent/present filter
 * @param {string} testName
 * @param {number} [page]
 * @param {number} [limit]
 * @param {boolean} [onlyAbsent] - if true returns only absent, false returns only present, undefined returns all
 */
export const getTestsByName = async (
  testName,
  page = 1,
  limit = 100,
  onlyAbsent = undefined,
) => {
  try {
    const body = {
      testName,
      page,
      limit,
    };

    if (typeof onlyAbsent !== "undefined") {
      body.onlyAbsent = onlyAbsent;
    }

    const response = await apiClient.post(
      `/api/test-score/get-tests-by-name`,
      body,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching tests by name:", error);
    throw error;
  }
};
export const getTestsByNameAndRollNumber = async (data) => {
  try {
    const response = await apiClient.post(
      `api/test-score/test-result-by-test-name-roll-number`,
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching tests by name:", error);
    throw error;
  }
};

// Check whether detailed analysis has already been uploaded for a test
export const getDetailedAnalysisUploadStatus = async (testName) => {
  try {
    const response = await apiClient.post(
      `/api/test-score/fetch-service-completion`,
      { test_name: testName },
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching detailed analysis upload status:", error);
    throw error;
  }
};

// Send test result SMS to students for a given test
export const sendTestResultMessage = async (testName) => {
  try {
    const response = await apiClient.post(
      `/api/test-score/send-test-result-message`,
      { test_name: testName },
    );
    return response.data;
  } catch (error) {
    console.error("Error sending test result message:", error);
    throw error;
  }
};

// Get detailed question-wise analysis (answer key vs student answers) by test name and roll number
export const getTestAnalysisByTestNameAndRollNumber = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/test-score/get-test-analysis-by-testname-and-roll-number`,
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching test analysis:", error);
    throw error;
  }
};

// Delete all tests by name
export const deleteTestsByName = async (testName) => {
  try {
    const response = await apiClient.post(
      `/api/test-score/delete-tests-by-name`,
      {
        testName,
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting tests by name:", error);
    throw error;
  }
};

// Update test score by ID
export const updateTestScore = async (id, testScoreData) => {
  try {
    const response = await apiClient.put(
      `/api/test-score/update-test-scores/${id}`,
      testScoreData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating test score:", error);
    throw error;
  }
};

// Delete single test score by ID
export const deleteTestScoreById = async (id) => {
  try {
    const response = await apiClient.delete(
      `/api/test-score/delete-test-scores/${id}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting test score:", error);
    throw error;
  }
};

export const bulkUploadAttendance = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-bulk-attendence",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading attendance file:", error);
    throw new Error("Error uploading attendance file");
  }
};
export const bulkUploadNewAttendanceSheet = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-bulk--new-attendence-sheet",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading attendance file:", error);
    throw new Error("Error uploading attendance file");
  }
};

// Bulk Kit Upload API
export const bulkUploadKits = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-bulk-kits",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading kits file:", error);
    // Extract error message from response if available
    if (error.response && error.response.data) {
      if (error.response.data.error) {
        throw new Error(error.response.data.error);
      } else if (error.response.data.message) {
        throw new Error(error.response.data.message);
      }
    }
    throw new Error(
      "Error uploading kits. Please check your file and try again.",
    );
  }
};

// Bulk Fee Upload API
export const bulkUploadFeeSubmissions = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-bulk-submissions",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading fee submissions file:", error);
    // Extract error message from response if available
    if (error.response && error.response.data) {
      if (error.response.data.error) {
        throw new Error(error.response.data.error);
      } else if (error.response.data.message) {
        throw new Error(error.response.data.message);
      }
    }
    throw new Error(
      "Error uploading fee submissions. Please check your file and try again.",
    );
  }
};

// Bulk First Installment Upload API
export const bulkUploadFirstInstallment = async (formData) => {
  try {
    const response = await apiClient.post(
      "/api/bulk/upload-bulk-first-installment",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading first installment file:", error);
    // Extract error message from response if available
    if (error.response && error.response.data) {
      if (error.response.data.error) {
        throw new Error(error.response.data.error);
      } else if (error.response.data.message) {
        throw new Error(error.response.data.message);
      }
    }
    throw new Error(
      "Error uploading first installment. Please check your file and try again.",
    );
  }
};

// Batch APIs
export const getAllBatches = async () => {
  try {
    const response = await apiClient.get("/api/batch/get-all-batches");
    return response.data;
  } catch (error) {
    console.error("Error fetching batches:", error);
    throw new Error("Error fetching batches");
  }
};

export const createBatch = async (batchData) => {
  try {
    const response = await apiClient.post("/api/batch/create-batch", batchData);
    return response.data;
  } catch (error) {
    console.error("Error creating batch:", error);
    throw new Error("Error creating batch");
  }
};

// export const getBatchById = async (batchId) => {
//   try {
//     const response = await apiClient.get(
//       `/api/batch/get-batch-by-id/${batchId}`
//     );
//     return response.data;
//   } catch (error) {
//     if (error.response && error.response.status === 404) {
//       return null;
//     }
//     console.error("Error fetching batch by ID:", error);
//     throw new Error("Error fetching batch by ID");
//   }
// };

export const updateBatch = async (batchId, batchData) => {
  try {
    const response = await apiClient.put(
      `/api/batch/update-batch-by-id/${batchId}`,
      batchData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating batch:", error);
    throw error;
  }
};

export const deleteBatch = async (batchId) => {
  try {
    const response = await apiClient.delete(
      `/api/batch/delete-batch-by-id/${batchId}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error deleting batch:", error);
    throw new Error("Error deleting batch");
  }
};

// Fee APIs
export const createFeeSubmission = async (feeData, email) => {
  try {
    const response = await apiClient.post(
      `/api/fee/create-fee-submission?email=${encodeURIComponent(email)}`,
      feeData,
    );
    return response.data;
  } catch (error) {
    // console.error("Error creating fee submission:", error);
    throw error;
  }
};

export const getAllFees = async (pageNumber, limit, status) => {
  try {
    const response = await apiClient.get(
      `/api/fee/get-all-fees?page=${pageNumber}&limit=${limit}&status=${status}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching fees:", error);
    throw new Error("Error fetching fees");
  }
};

export const updateFeeOfStudent = async (feeId, feeData) => {
  try {
    const response = await apiClient.put(
      `/api/fee/update-fee/${feeId}`,
      feeData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating fee of student:", error);
    throw new Error("Error updating fee of student");
  }
};

export const checkRollNumberExists = async (rollNo) => {
  try {
    const response = await apiClient.get(
      `/api/student/check-roll-number/${rollNo}`,
    );
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return null;
    }
    console.error("Error fetching fee by ID:", error);
    throw new Error("Error fetching fee by ID");
  }
};

export const getFeeByRollNumber = async (rollNo) => {
  try {
    const response = await apiClient.get(
      `/api/fee/get-fee-by-roll-number/${rollNo}`,
    );
    return response.data;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return null;
    }
    console.error("Error fetching fee by roll number:", error);
    throw new Error("Error fetching fee by roll number");
  }
};

export const getStudentsByNameMobileSession = async (
  name,
  mobile,
  sessionYear,
  page = 1,
  limit = 10,
) => {
  try {
    const response = await apiClient.get(
      `/api/fee/get-student-by-name-session-mobile?name=${name}&mobile=${mobile}&sessionYear=${sessionYear}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.error(
      "Error fetching students by name, mobile, and session:",
      error,
    );
    throw error;
  }
};

// Attendance APIs
export const getAttendanceByDate = async (date, page, limit) => {
  try {
    const response = await apiClient.get(
      `/api/student/get-attendence-by-date?date=${date}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching attendance by date:", error);
    throw new Error("Error fetching attendance by date");
  }
};

export const addAttendance = async (attendanceData) => {
  try {
    const response = await apiClient.post(
      "/api/student/add-attendance",
      attendanceData,
    );
    return response.data;
  } catch (error) {
    console.error("Error adding attendance:", error);
    throw new Error("Error adding attendance");
  }
};

export const getAttendanceByRollNumber = async (
  rollNumber,
  page = 1,
  limit = 10,
) => {
  try {
    const response = await apiClient.get(
      `/api/student/get-attendence-by-rollnumber/${rollNumber}?page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching attendance by roll number:", error);
    throw new Error("Error fetching attendance by roll number");
  }
};

// Marks comparison
export const getMarksComparisonByRollNumber = async (rollNumber) => {
  try {
    const response = await apiClient.get(
      `api/test-score/get-all-attended-tests/${rollNumber}`,
    );
    return response?.data;
  } catch (error) {
    // If it's a 404, throw the specific error message from the server
    if (error.response && error.response.status === 404) {
      const errorMessage =
        error.response.data?.message || "No scores found for this roll number";
      throw error; // Re-throw the error so the component can access the response
    }
    console.error("Error fetching marks comparison by roll number:", error);
    throw error; // Re-throw other errors as well
  }
};

// Super Admin Dashboard APIs
export const getDashboardStats = async () => {
  try {
    const response = await apiClient.get("/api/dashboard/stats");
    return response.data;
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    throw new Error("Error fetching dashboard stats");
  }
};

export const getBatchWiseStats = async () => {
  try {
    const response = await apiClient.get("/api/dashboard/batch-wise-stats");
    return response.data;
  } catch (error) {
    console.error("Error fetching batch wise stats:", error);
    throw new Error("Error fetching batch wise stats");
  }
};

export const getAttendanceStats = async (startDate, endDate) => {
  try {
    const response = await apiClient.get(
      `/api/dashboard/attendance-stats?startDate=${startDate}&endDate=${endDate}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching attendance stats:", error);
    throw new Error("Error fetching attendance stats");
  }
};

export const getTestAttendanceStats = async () => {
  try {
    const response = await apiClient.get(
      "/api/dashboard/test-attendance-stats",
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching test attendance stats:", error);
    throw new Error("Error fetching test attendance stats");
  }
};

export const downloadReport = async (reportType, filters = {}) => {
  try {
    const queryParams = new URLSearchParams({
      type: reportType,
      ...filters,
    });
    const response = await apiClient.get(
      `/api/dashboard/download-report?${queryParams.toString()}`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error downloading report:", error);
    throw new Error("Error downloading report");
  }
};

export const getWeeklyAttendanceStats = async (weekStartDate) => {
  try {
    const response = await apiClient.get(
      `/api/dashboard/weekly-attendance?weekStart=${weekStartDate}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching weekly attendance stats:", error);
    throw new Error("Error fetching weekly attendance stats");
  }
};

export const createUser = async (userData) => {
  try {
    const response = await apiClient.post(
      "/api/user-roles/create-user",
      userData,
    );
    return response.data;
  } catch (error) {
    console.error("Error creating user:", error);
    throw new Error("Error creating user");
  }
};

export const getSummaryStats = async (sessionYear) => {
  try {
    const summaryStats = await apiClient.get(
      `/api/report/summary?sessionYear=${encodeURIComponent(sessionYear)}`,
    );
    return summaryStats.data;
  } catch (error) {
    console.error("Error fetching summary stats:", error);
    throw new Error("Error fetching summary stats");
  }
};

export const addSingleTestReport = async (apiData) => {
  try {
    const summaryStats = await apiClient.post(
      "/api/test-score/create-test-score",
      apiData,
    );
    return summaryStats;
  } catch (error) {
    console.error("Error fetching summary stats:", error);
    throw new Error("Error fetching summary stats");
  }
};

// Export APIs
export const exportStudentData = async (
  rollStart,
  rollEnd,
  feeRequired = false,
) => {
  try {
    const queryParams = new URLSearchParams({
      rollstart: rollStart.toString(),
      rollend: rollEnd.toString(),
      "fee-required": feeRequired.toString(),
    });

    const response = await apiClient.get(
      `/api/data/export-data?${queryParams.toString()}`,
      {
        responseType: "blob", // Important for file downloads
      },
    );

    return response.data; // This will be a blob
  } catch (error) {
    console.error("Error exporting student data:", error);
    throw new Error("Error exporting student data");
  }
};

// Sync Batches API
export const syncBatches = async () => {
  try {
    const response = await apiClient.post("/api/batch/sync-batches");
    return response.data;
  } catch (error) {
    console.error("Error syncing batches:", error);
    throw new Error("Error syncing batches");
  }
};

// Get admission requests by date
export const getAdmissionRequestsByDate = async (
  startDate,
  endDate,
  page = 1,
  limit = 20,
  course,
  admissionStatus,
) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-students-requests-by-date?startDate=${encodeURIComponent(
        startDate,
      )}&endDate=${encodeURIComponent(
        endDate,
      )}&page=${page}&limit=${limit}&course=${encodeURIComponent(course)}&admissionStatus=${encodeURIComponent(
        admissionStatus,
      )}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching admission requests:", error);
    throw new Error("Error fetching admission requests");
  }
};
export const getAdmissionIDSByDate = async (
  startDate,
  endDate,
  page = 1,
  limit = 20,
) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-students-ids-by-date?startDate=${startDate}&endDate=${endDate}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching admission requests:", error);
    throw new Error("Error fetching admission requests");
  }
};

// Download admission form
export const downloadAdmissionForm = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/download-form/${formNumber}`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error downloading admission form:", error);
    throw new Error("Error downloading admission form");
  }
};

// Get admission requests by mobile number
export const getAdmissionRequestsByMobile = async (
  mobileNumber,
  page = 1,
  limit = 20,
) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-admission-requests-by-mobile/${mobileNumber}?page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching admission requests by mobile:", error);
    throw new Error("Error fetching admission requests by mobile");
  }
};

// Get admission request by form number
export const getAdmissionRequestByFormNumber = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-admission-request-by-form-number/${formNumber}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching admission request by form number:", error);
    throw new Error("Error fetching admission request by form number");
  }
};

// Update discount by HOD
export const updateDiscountByHOD = async ({
  formNo,
  email,
  amount,
  remarks,
  approvedBy,
}) => {
  try {
    const response = await apiClient.post(
      "/api/admissions/update-discount-by-hods",
      { formNo, email, amount, remarks, approvedBy },
    );
    return response.data;
  } catch (error) {
    console.error("Error updating discount:", error);
    throw error;
  }
};

// Update admission request by form number
export const updateAdmissionRequestByFormNumber = async (formNumber, data) => {
  try {
    const response = await apiClient.put(
      `/api/admissions/update-admission-request-by-form-number/${formNumber}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating admission request by form number:", error);
    throw error;
  }
};

// Get admission request by receipt number
export const getAdmissionRequestByReceipt = async (receiptNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-admission-request-by-receipt/?receiptNumber=${encodeURIComponent(
        receiptNumber,
      )}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching admission request by receipt:", error);
    throw new Error("Error fetching admission request by receipt");
  }
};

// Get students requests by date
// export const getStudentsRequestsByDate = async (date, page = 1, limit = 20) => {
//   try {
//     const response = await apiClient.get(
//       `/api/admissions/get-students-requests-by-date?date=${date}&page=${page}&limit=${limit}`
//     );
//     return response.data;
//   } catch (error) {
//     console.error("Error fetching students requests:", error);
//     throw new Error("Error fetching students requests");
//   }
// };

// Get all batch names
export const getAllBatchNames = async () => {
  try {
    const response = await apiClient.get("/api/batch/get-all-batches-names");
    return response.data;
  } catch (error) {
    console.error("Error fetching batch names:", error);
    throw new Error("Error fetching batch names");
  }
};

export const getAllBatchNamesForBatchUpdate = async (course) => {
  try {
    const response = await apiClient.get(
      `/api/batch/get-all-batches-names-for-batch-update?course=${course}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching batch names:", error);
    throw new Error("Error fetching batch names");
  }
};

// Filter students API
export const filterStudents = async (filters) => {
  try {
    const queryParams = new URLSearchParams();

    if (filters.batch) queryParams.append("batch", filters.batch);
    if (filters.rollStart)
      queryParams.append("rollStart", filters.rollStart.toString());
    if (filters.rollEnd)
      queryParams.append("rollEnd", filters.rollEnd.toString());
    if (filters.page) queryParams.append("page", filters.page.toString());
    if (filters.limit) queryParams.append("limit", filters.limit.toString());

    const url = `/api/student/filter${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    const response = await apiClient.get(url);
    return response.data;
  } catch (error) {
    console.error("Error filtering students:", error);
    throw new Error("Error filtering students");
  }
};

// Update student meta information
export const updateStudentMetaInfo = async (id, data) => {
  // console.log("id and data from update student info --->", id, data);
  // return true
  try {
    const response = await apiClient.put(
      `/api/student/update-student-meta-info/${id}`,
      data,
    );
    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};

// Upload student image
export const uploadStudentImageFile = async (imageFile) => {
  try {
    const formData = new FormData();
    formData.append("image", imageFile);

    const response = await apiClient.post(
      "/api/student/upload-image",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error uploading image:", error);
    throw error;
  }
};

// Update student image by roll number
export const updateStudentImage = async (rollNo, imageData) => {
  try {
    const response = await apiClient.put(
      `/api/student/update-student-image/${rollNo}`,
      imageData,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating student image:", error);
    throw error;
  }
};

// Challan APIs
export const fetchChallanData = async ({
  id,
  startDate,
  endDate,
  page = 1,
  limit = 25,
  onlyKit = true,
  subid = "",
}) => {
  try {
    const response = await apiClient.post("/api/kit/challan/data", {
      id,
      startDate,
      endDate,
      page,
      limit,
      onlyKit,
      subid,
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching challan data:", error);
    throw error;
  }
};

export const createChallan = async ({
  id,
  quantity,
  date,
  challanNumber,
  publishingPress,
  image,
  onlyParent,
  sub_id,
}) => {
  try {
    const response = await apiClient.post("/api/kit/challan/create", {
      id,
      quantity,
      date,
      challanNumber,
      publishingPress,
      image,
      onlyParent,
      sub_id,
    });
    return response.data;
  } catch (error) {
    console.error("Error creating challan:", error);
    throw error;
  }
};

// Download receipts by date range
export const downloadReceiptsByDateRange = async (
  startDate,
  endDate,
  sessionYear,
) => {
  try {
    const response = await apiClient.get(
      `/api/report/receipts-by-date?startDate=${startDate}&endDate=${endDate}&sessionYear=${sessionYear}`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  } catch (error) {
    console.error("Error downloading receipts:", error);
    throw error;
  }
};

// get cWSAT Discount
// Update discount by HOD
export const getCWSATDiscount = async (formNo) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-cwsat-discount-details/${formNo}`,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating discount:", error);
    throw error;
  }
};

// Update discount by HOD
export const updateDiscountOnForm = async (form) => {
  try {
    const response = await apiClient.post(
      `/api/admissions/update-discont-in-form`,
      form,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating discount:", error);
    throw error;
  }
};

// Export CWSAT details to Excel
export const exportCwsatDetails = async ({
  startDate,
  endDate,
  sessionYear,
}) => {
  try {
    const params = new URLSearchParams();
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);
    if (sessionYear && sessionYear !== "all")
      params.append("sessionYear", sessionYear);

    const response = await apiClient.get(
      `/api/cwsat/export-cwsat-details?${params.toString()}`,
      {
        responseType: "blob",
      },
    );
    return response;
  } catch (error) {
    if (error?.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        throw new Error(parsed.message || "Failed to export CWSAT details");
      } catch (parseErr) {
        if (
          parseErr.message &&
          parseErr.message !== "Failed to export CWSAT details"
        ) {
          throw parseErr;
        }
      }
    }
    throw error;
  }
};

// Search CWSAT students
export const searchCwsatStudents = async ({
  formNumber,
  mobileNumber,
  fatherName,
  motherName,
  studentName,
  sessionYear,
  page = 1,
  limit = 20,
}) => {
  try {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", limit.toString());

    if (formNumber && formNumber.trim())
      params.append("formNumber", formNumber.trim());
    if (mobileNumber && mobileNumber.trim())
      params.append("mobileNumber", mobileNumber.trim());
    if (fatherName && fatherName.trim())
      params.append("fatherName", fatherName.trim());
    if (motherName && motherName.trim())
      params.append("motherName", motherName.trim());
    if (studentName && studentName.trim())
      params.append("studentName", studentName.trim());
    if (sessionYear && sessionYear !== "all")
      params.append("sessionYear", sessionYear);

    const response = await apiClient.get(
      `/api/cwsat/search-cwsat-students?${params.toString()}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
