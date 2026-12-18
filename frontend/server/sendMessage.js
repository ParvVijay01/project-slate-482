import axios from "axios";
import apiClient from "./config";

export const sendStudentAbsentMessages = async (formdata) => {
  try {
    const response = await apiClient.post(
      "/api/message/send-student/absent-message",
      formdata,
    );
  } catch (error) {
    throw error;
  }
};

export const sendDueDateIncomingMessage = async (data, token) => {
  if (!token) {
    throw new Error("A bearer token is required to send fee messages");
  }

  try {
    const response = await apiClient.post(
      "/api/message/send-due-date-incomming-message",
      data,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );
    return response.data;
  } catch (error) {
    console.error(
      "Error sending due-date incoming message:",
      error?.message || "Unknown error",
    );
    throw error;
  }
};
