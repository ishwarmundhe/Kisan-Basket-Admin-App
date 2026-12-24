import axios from "axios";
import { localStore } from "../utils/localStore";
import { API_BASE_URL } from "@env";
import { refreshAccessToken } from "../client/refreshAccessToken";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(
  async (config) => {
    const token = await localStore.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;
    await refreshAccessToken();
    // The request interceptor attaches the new token from storage.
    return axiosInstance(originalRequest);
  },
);

export default axiosInstance;
