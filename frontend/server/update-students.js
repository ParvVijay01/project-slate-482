import apiClient from "./config";

export const getStudentById = async (id) => {
  try {
    const response = await apiClient.get(
      `/api/student/get-student-by-id/${id}`,
    );
    return response.data;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

export const updateStudentInfo = async (id, data) => {
  // console.log("id and data from update student info --->", id, data);
  // return true
  try {
    const response = await apiClient.put(
      `/api/student/update-student-info/${id}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(err);
    throw err;
  }
};

export const updateStudentMetaInfo = async (id, data) => {
  // console.log("id and data from update student info --->", id, data);
  // return true
  try {
    const response = await apiClient.put(
      `/api/student/update-student-meta-info/${id}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(err);
    throw err;
  }
};

export const updateStudentAddressInfo = async (id, data) => {
  // console.log("id and data from update student info --->", id, data);
  // return true
  try {
    const response = await apiClient.put(
      `/api/student/update-student-address-info/${id}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw err;
  }
};

export const updateStudentParentInfo = async (id, data) => {
  // console.log("id and data from update student info --->", id, data);
  // return true
  try {
    const response = await apiClient.put(
      `/api/student/update-student-parent-info/${id}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(err);
    throw err;
  }
};

export const updateStudentStatus = async (data) => {
  // console.log("id and data from update student status --->",data);
  // return true
  try {
    const response = await apiClient.put(
      `api/update-status-and-batch/create-refund-and-update-batch`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const getAdmissionCancellationDetailsByRollNumber = async (
  rollNumber,
) => {
  try {
    const response = await apiClient.get(
      `/api/cancel-adm/get-cancellation-data-by-rollNumber/${rollNumber}`,
    );

    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};
export const cancelStudentAdmssion = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/cancel-adm/cancel-student-admission`,
      data,
    );

    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};

export const getRefundData = async (status, page, limit) => {
  try {
    const response = await apiClient.get(
      `/api/update-status-and-batch/get-refund-data-by-status/${status}?page=${page}&limit=${limit}`,
    );

    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};
export const processRefundRequest = async (rollNumber, data) => {
  try {
    const response = await apiClient.put(
      `/api/update-status-and-batch/process-refund/${rollNumber}`,
      data,
    );

    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};
export const processRefundPayment = async (rollNumber, data) => {
  try {
    console.log(data);

    const response = await apiClient.put(
      `/api/update-status-and-batch/process-refund-payment/${rollNumber}`,
      data,
    );

    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};
export const getRefundsDataByRollNumberAndStatus = async (
  rollNumber,
  status,
) => {
  try {
    // console.log(data);

    const response = await apiClient.get(
      `/api/update-status-and-batch/process-refund-data-by-roll-and-status/${rollNumber}/${status}`,
    );

    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};
export const deleteRefundByRollNumber = async (rollNumber) => {
  try {
    // console.log(data);

    const response = await apiClient.delete(
      `/api/update-status-and-batch/delete-refund-roll-number/${rollNumber}`,
    );

    return response.data;
  } catch (err) {
    console.log(err);
    throw err;
  }
};

export const returnKits = async (rollNumber, kitObject) => {
  try {
    const response = await apiClient.put(
      `/api/kit/return-and-reasign/${rollNumber}`,
      kitObject,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const assignKit = async (rollNumber, kitObject) => {
  try {
    const response = await apiClient.put(
      `/api/kit/re-assign-kit/${rollNumber}`,
      kitObject,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const updateKitQuantity = async (object) => {
  try {
    const response = await apiClient.put(`/api/kit/update-kit-qty`, object);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const createKitDemand = async (object) => {
  try {
    const response = await apiClient.post(`/api/kit/add-kit-demand`, object);
    return response.data;
  } catch (error) {
    throw error;
  }
};
export const getStudentKitsBySessionYear = async (year, page, limit) => {
  try {
    const response = await apiClient.get(
      `/api/kit/get-kits-of-students-by-session-year/${year}?page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    throw error;
  }
};

// /**
//  * Update student exam center
//  * @param {Object} data - Data containing rollNo and centerAddress
//  * @param {number} data.rollNo - Student roll number
//  * @param {string} data.centerAddress - New center address
//  * @returns {Promise} Response data
//  */
export const updateStudentCenter = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/student/update-student-center`,
      data,
    );
    return response.data;
  } catch (error) {
    console.error("Error updating student center:", error);
    throw error;
  }
};
