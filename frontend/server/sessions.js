import apiClient from "./config";

export const fetchAllSessionsAndCurrentSession = async () => {
  try {
    const response = await apiClient.get(
      "/api/session-manager/get-session-details",
    );
    return response.data;
  } catch (error) {
    console.log(error);

    throw error;
  }
};
export const createNewSessionYearAPI = async (data) => {
  try {
    const response = await apiClient.post(
      "/api/session-manager/create-session-year",
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const verifySuperAdminPassword = async (data) => {
  try {
    const response = await apiClient.post(
      "/api/auth/verify-password/super-admin",
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getFormDetailsForVerification = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-form-details-by/${formNumber}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getFormDetailsForVerificationBeforeOTP = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-form-details-before-otp/${formNumber}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const generateOTPForFormNumber = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/generate-adm-form-verification-otp/${formNumber}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateSessionYearDetails = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/session-manager/update-session-data`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(error);

    throw error;
  }
};
export const getQueryDetails = async (page, limit) => {
  try {
    const response = await apiClient.get(
      `/api/enquiry/get-all-enquiries?page=${page}&limit=${limit}`,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getBDTeamSummary = async (startDate, endDate) => {
  try {
    const response = await apiClient.get(`/api/enquiry/bd-team/summary`, {
      params: {
        startDate,
        endDate,
      },
    });

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getBDTeamCount = async (
  startDate,
  endDate,
  counselorName = "all",
) => {
  try {
    const response = await apiClient.get(`/api/enquiry/bd-team/count`, {
      params: {
        startDate,
        endDate,
        counselorName,
      },
    });

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getBDTeamLeads = async ({
  startDate,
  endDate,
  counselorName,
  page = 1,
  limit = 10,
}) => {
  try {
    const params = {
      startDate,
      endDate,
      counselorName,
      page,
      limit,
    };

    const response = await apiClient.get(`/api/enquiry/bd-team/leads`, {
      params,
    });

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getBDTeamMembers = async () => {
  try {
    const response = await apiClient.get(`/api/user-roles/bd-team-members`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateQuery = async (id, data) => {
  try {
    const response = await apiClient.put(
      `/api/enquiry/update-enquiry-status/${id}`,
      data,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getWalkInEnquiries = async ({
  page = 1,
  limit = 25,
  ...filters
}) => {
  try {
    const response = await apiClient.post(
      `/api/enquiry/get-walk-in-queries?page=${page}&limit=${limit}`,
      {
        page,
        limit,
        ...filters,
      },
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const createLeadEnquiry = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/enquiry/ceate-lead-enquiry`,
      data,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const exportWalkInEnquiries = async (startDate, endDate) => {
  try {
    const response = await apiClient.get(
      `/api/enquiry/export-offline-center-enquiries?startDate=${startDate}&endDate=${endDate}`,
      {
        responseType: "blob", // IMPORTANT
      },
    );

    return response;
  } catch (error) {
    throw error;
  }
};

export const updateWalkInEnquiryQuery = async (id, query) => {
  try {
    const response = await apiClient.put(
      `/api/enquiry/update-enquiry-query/${id}`,
      { query },
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateWalkInStatusRemark = async (id, data) => {
  try {
    const response = await apiClient.put(
      `/api/enquiry/update-status-remark/${id}`,
      data,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetchQueryDetails = async () => {
  try {
    const response = await apiClient.get(
      `/api/auth/default-data/settings/get-secret/razorpay`,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateRazoryaDetails = async (details) => {
  try {
    const response = await apiClient.put(
      `/api/auth/default-data/settings/update/razorpay`,
      details,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetStudentKitInfoByRollNumber = async (rollNo) => {
  try {
    const response = await apiClient.get(
      `/api/kit/search-by-roll?rollNo=${rollNo}`,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};
export const fetStudentKitInfoByRollNumberForKitDistribution = async (
  rollNo,
) => {
  try {
    const response = await apiClient.get(
      `/api/kit/search-student-for-kit-distribution?rollNo=${rollNo}`,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};
export const fetStudentKitInfoByRollNumberForSetDistribution = async (
  rollNo,
) => {
  try {
    const response = await apiClient.get(
      `/api/kit/search-student-for-set-distribution?rollNo=${rollNo}`,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};
export const assignStudentKitsV2 = async (obj) => {
  try {
    const response = await apiClient.post(
      `/api/kit/v2/assign-kits-to-student`,
      obj,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};
export const assignStudentSetV2 = async (obj) => {
  try {
    const response = await apiClient.post(
      `/api/kit/v2/assign-sets-to-student`,
      obj,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};
export const updateStudentKitDetails = async (id, email, details) => {
  try {
    const response = await apiClient.post(
      `/api/kit/update-kits/${id}/${email}`,
      details,
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

// CWSAT OTP Generation
export const generateCwsatOTP = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/cwsat/cwsat-otp-generation?formNumber=${encodeURIComponent(
        formNumber,
      )}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get CWSAT Forms
export const getCwsatForms = async (
  sessionYear,
  startDate,
  endDate,
  page = 1,
  limit = 20,
) => {
  try {
    const response = await apiClient.get(
      `/api/cwsat/get-cwsat-forms?sessionYear=${encodeURIComponent(
        sessionYear,
      )}&startDate=${startDate}&endDate=${endDate}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get Session Details for CWSAT
export const getCwsatSessionDetails = async () => {
  try {
    const response = await apiClient.get(
      `/api/session-manager/get-session-details`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get CWSAT Statistics
export const getCwsatStatistics = async (sessionYear) => {
  try {
    const response = await apiClient.get(
      `/api/cwsat/get-cwsat-statistics?sessionYear=${encodeURIComponent(
        sessionYear,
      )}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateCWSATPayment = async (data) => {
  try {
    const response = await apiClient.put(
      `api/cwsat/update-cwsat-payment`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Update Admission Request Payment
export const updateAdmissionPayment = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/auth/update-admission-fees`,
      data,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get Admission Statistics by Session Year
export const getAdmissionStatsBySessionYear = async (sessionYearId) => {
  try {
    const response = await apiClient.get(
      `/api/auth/get-admission-form-stats/by-session-year?sessionYearId=${encodeURIComponent(
        sessionYearId,
      )}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get Admission Form Stats by Date Range with Pagination
export const getAdmissionFormStatsByDateRange = async (
  startDate,
  endDate,
  page = 1,
  limit = 10,
) => {
  try {
    const response = await apiClient.get(
      `/api/auth/get-admission-form-stats/by-date-range?startDate=${encodeURIComponent(
        startDate,
      )}&endDate=${encodeURIComponent(endDate)}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get Admission Forms by Session Year and Date with Pagination
export const getAdmissionFormsBySessionYearDate = async (
  sessionYearId,
  date,
  page = 1,
  limit = 10,
) => {
  try {
    const response = await apiClient.get(
      `/api/auth/get-admission-form-stats/by-session-year-date?sessionYearId=${encodeURIComponent(
        sessionYearId,
      )}&page=${page}&limit=${limit}&date=${date}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Export CWSAT details to Excel by date range & optional sessionYear
export const exportCwsatDetails = async ({
  startDate,
  endDate,
  sessionYear,
}) => {
  try {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (sessionYear && sessionYear !== 'all')
      params.append('sessionYear', sessionYear);

    const response = await apiClient.get(
      `/api/cwsat/export-cwsat-details?${params.toString()}`,
      {
        responseType: 'blob',
      },
    );
    return response;
  } catch (error) {
    if (error?.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        const parsed = JSON.parse(text);
        throw new Error(parsed.message || 'Failed to export CWSAT details');
      } catch (parseErr) {
        if (
          parseErr.message &&
          parseErr.message !== 'Failed to export CWSAT details'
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
    params.append('page', page.toString());
    params.append('limit', limit.toString());

    if (formNumber && formNumber.trim())
      params.append('formNumber', formNumber.trim());
    if (mobileNumber && mobileNumber.trim())
      params.append('mobileNumber', mobileNumber.trim());
    if (fatherName && fatherName.trim())
      params.append('fatherName', fatherName.trim());
    if (motherName && motherName.trim())
      params.append('motherName', motherName.trim());
    if (studentName && studentName.trim())
      params.append('studentName', studentName.trim());
    if (sessionYear && sessionYear !== 'all')
      params.append('sessionYear', sessionYear);

    const response = await apiClient.get(
      `/api/cwsat/search-cwsat-students?${params.toString()}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const exportCWSATDetails = async (sessionYear, start, end) => {
  try {
    const response = await apiClient.get(
      `/api/auth/cwsat/export/excel?sessionYear=${encodeURIComponent(
        sessionYear,
      )}&start=${start}&end=${end}`,
      {
        responseType: "blob", // IMPORTANT
      },
    );
    return response;
  } catch (error) {
    throw error;
  }
};

export const exportDataByDateRangeAndModel = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/data/export-data-by/date-range-and-model`,
      data,
      {
        responseType: "blob", // IMPORTANT
      },
    );
    return response;
  } catch (error) {
    throw error;
  }
};

export const exportAdmissionRegistrationDetails = async (
  sessionYear,
  start,
  end,
) => {
  try {
    const response = await apiClient.get(
      `/api/auth/admission-registration/export/excel?sessionYearId=${encodeURIComponent(
        sessionYear,
      )}&start=${start}&end=${end}`,
      {
        responseType: "blob", // IMPORTANT
      },
    );
    return response;
  } catch (error) {
    throw error;
  }
};

// Get Student Statistics by Roll Number
export const getStudentStatsBySessionYear = async (minRollNumber) => {
  try {
    const response = await apiClient.get(
      `/api/auth/get-student-stats-by-sessionYear?sessionYear=${minRollNumber}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Get Submissions by Date
export const getSubmissionsByDate = async (
  startDate,
  endDate,
  sessionYear,
  page = 1,
  limit = 20,
) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-submissions-by-date?startDate=${startDate}&endDate=${endDate}&sessionYear=${sessionYear}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const extraKitAssignment = async (askedBy, reason, date, kits) => {
  try {
    const response = await apiClient.post(
      `/api/kit/extra-kit-assignment/${askedBy}/${reason}/${date}`,
      { kits },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getKitDistributionCount = async (sessionYear) => {
  try {
    const response = await apiClient.get(
      `/api/kit/distribution-count/${sessionYear}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getExtraDistributionCount = async () => {
  try {
    const response = await apiClient.get(`/api/kit/extra-distribution-count`);
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const getKitDemandDetailsAPI = async () => {
  try {
    const response = await apiClient.get(`/api/kit/get-kit-demand`);
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const getIDCards = async (sessionYear, page, limit, card) => {
  try {
    const response = await apiClient.post(
      `/api/student/get-bulk-ids/${sessionYear}?page=${page}&limit=${limit}`,
      { cards: card },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const getGreenIDCards = async (course, page, limit) => {
  try {
    const response = await apiClient.get(
      `/api/student/get-green-id-cards?course=${course}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const exportAdditionalIdCardExcel = async (course) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/export-additional-id-card-excel?course=${encodeURIComponent(
        course,
      )}`,
      {
        responseType: "blob", // IMPORTANT
      },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const updateGreenIDCardStatus = async (rollNo) => {
  try {
    const response = await apiClient.put(`/api/student/update-green-id-cards`, {
      rollNo,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const downloadIdCardExcel = async (sessionYear, page, limit, card) => {
  try {
    const response = await apiClient.post(
      `/api/student/download-bulk-ids/${sessionYear}?page=${page}&limit=${limit}`,
      { cards: card },
      {
        responseType: "blob", // IMPORTANT
      },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getAllBatches = async () => {
  try {
    const response = apiClient.get("/api/batch/get-all-batches");
    return response;
  } catch (error) {
    throw error;
  }
};
export const getEnrollmentDetails = async () => {
  try {
    const response = apiClient.get("/api/admissions/get-enrollment-details");
    return response;
  } catch (error) {
    throw error;
  }
};
export const getStudentByFormNumber = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/student/get-student-by-form-number/${formNumber}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const sendInvoiceToEmail = async (pdfBlob, emailData) => {
  try {
    const formData = new FormData();

    // Add PDF file to form data
    formData.append("pdf", pdfBlob, "invoice.pdf");

    // Add email data
    formData.append("rollNo", emailData.rollNo);

    const response = await apiClient.post(
      "/api/admissions/send-invoice-accountant",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error("Send invoice email failed:", error);
    throw error;
  }
};

export const updateCurrentSessionAPI = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/session-manager/update-current-session/${data}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const updatCourseSessionYear = async (sessionYear, type) => {
  try {
    const response = await apiClient.put(
      `/api/session-manager/update-course-session-year/${sessionYear}/${type}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const fetchAttendanceAPI = async (query) => {
  try {
    // console.log(`QUERy`, query);
    const response = await apiClient.get(
      `/api/attendance/get-attendance-summery-by-date-and-count?${query}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deleteAttendanceByDate = async (date) => {
  try {
    const response = await apiClient.delete(
      `/api/attendance/delete-attendance-by-date?date=${date}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const exportStudentAttendanceReportByDate = async (date) => {
  try {
    const response = await apiClient.get(
      `/api/attendance/export-student-attendance-report-by-date?date=${encodeURIComponent(date)}`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const exportDistributedKitsBySessionAndKitId = async (
  sessionYear,
  kitId,
) => {
  try {
    const response = await apiClient.get(
      `/api/kit/export-distributed-kits-by-session-and-kit-id?sessionYear=${sessionYear}&kitId=${kitId}`,
      {
        responseType: "blob", // Important for handling Excel files
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      },
    );
    return response;
  } catch (error) {
    throw error;
  }
};

export const exportDistributedKitsByBatch = async (sessionYear, batchName) => {
  try {
    const response = await apiClient.get(
      `/api/kit/export-distributed-kits-by-batch?sessionYear=${sessionYear}&batchName=${batchName}`,
      {
        responseType: "blob", // Important for handling Excel files
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        },
      },
    );
    return response;
  } catch (error) {
    throw error;
  }
};
