import { setAuthState } from "@/components/redux/auth-slice";
import STORE from "@/components/redux/store";
import axios from "axios";
// import toast from "react-hot-toast";

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_BASE_URL || "",
  withCredentials: true, // REQUIRED for sending cookies
});

// Request interceptor – no token needed, cookie is automatic
apiClient.interceptors.request.use(
  function (config) {
    return config; // browser will send cookie automatically
  },
  function (error) {
    return Promise.reject(error);
  },
);

// Response interceptor
apiClient.interceptors.response.use(
  function (response) {
    return response;
  },
  function (error) {
    if (error?.response?.status === 401) {
      STORE.dispatch(
        setAuthState({
          isAuthenticated: false,
          userName: "",
          role: "",
          email: "",
          phone: "",
          token: "",
        }),
      );

      // toast.error("Please Login Again");
    }

    return Promise.reject(error);
  },
);

export default apiClient;
