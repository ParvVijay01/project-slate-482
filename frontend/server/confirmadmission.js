import apiClient from "./config";

export const updateCWSAT = async (formNumber, data) => {
  try {
    const response = await apiClient.put(
      `/api/admissions/update-cwsat/${formNumber}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const confirmAdmissionOffline = async (
  formNumber,
  data,
  onlyFees,
  mail,
  batchTiming,
  batch_id,
) => {
  try {
    // console.log(onlyFees);

    const queryParams = new URLSearchParams({
      onlyFee: String(onlyFees),
      email: mail,
      batch_id: batch_id,
    });

    if (batchTiming) {
      queryParams.append("batchTiming", batchTiming);
    }

    const response = await apiClient.put(
      `/api/admissions/confirm-admission/offline/${formNumber}/sub-type?${queryParams.toString()}`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const getIDCardInfoByFormNumber = async (formNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-id-card/formnumber/${formNumber}`,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const getIDCardInfoByRollNumber = async (rollNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-id-card/rollNumber/${rollNumber}`,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const updateIDCardStatus = async (studentId) => {
  try {
    const response = await apiClient.put(
      `/api/admissions/update-student-id-card`,
      studentId,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const updateStudentImageAndName = async (formData) => {
  try {
    const response = await apiClient.put(
      `/api/student/update-student-for-id/image-name`,
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const getGreenCardStatus = async (rollNumber) => {
  try {
    const response = await apiClient.get(
      `/api/admissions/get-green-card-status/${rollNumber}`,
    );

    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const requestNewIDCard = async (rollNo, reason) => {
  try {
    const response = await apiClient.post(
      `/api/student/get-id-cards-by-request`,
      {
        rollNo,
        reason,
      },
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const allowForKits = async (rollNo, reason) => {
  try {
    const response = await apiClient.post(`/api/student/allow-for-kits`, {
      rollNo,
      reason,
    });
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const checkAndSaveRollNumberDiscount = async ({
  formNumber,
  rollNumber,
  amount,
  email,
}) => {
  try {
    const response = await apiClient.post(
      `/api/admissions/check-n-save-roll-number-discount`,
      { formNumber, rollNumber, amount, email },
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const deleteRollNumberDiscount = async (formNumber, rollNo) => {
  try {
    const response = await apiClient.delete(
      `/api/admissions/delete-discount-by-form-roll-number?formNumber=${formNumber}&rollNo=${rollNo}`,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export const getAdmissionPhasesOffline = async () => {
  try {
    const response = await apiClient.get(
      "/api/phases/get-admission-phases-offline",
    );

    return response.data;
  } catch (error) {
    console.error("Image upload failed:", error);
    throw error;
  }
};
