import apiClient from "./config";

export const fetchAdminChargesDataAPI = async (data, page, limit) => {
  try {
    const response = await apiClient.get(
      `/api/payment/fees/get-administrative-charges?rollNo=${data.rollNo}&startDate=${data.startDate}&endDate=${data.endDate}&page=${page}&limit=${limit}`,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const submitAdminChargesDataAPI = async (data) => {
  try {
    const response = await apiClient.post(
      `/api/payment/fees/submit-administrative-charges`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const updateAdminChargesDataAPI = async (data) => {
  try {
    const response = await apiClient.put(
      `/api/payment/fees/update-administrative-charges`,
      data,
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
export const exportAdminChargesDataAPI = async (startDate, endDate) => {
  try {
    const response = await apiClient.get(
      `/api/payment/fees/export-administrative-charges?startDate=${startDate}&endDate=${endDate}`,
      {
        responseType: "blob", // 🔴 REQUIRED
      },
    );
    return response.data;
  } catch (error) {
    console.log(error);
    throw error;
  }
};
