import axios from 'axios';
import { Platform } from 'react-native';

// In development:
// - Android Emulator uses 10.0.2.2
// - iOS Simulator / Web uses localhost
// - Physical device uses your machine's LAN IP
const BASE_URL = Platform.select({
  android: 'http://10.0.2.2:5001/api',
  ios: 'http://localhost:5001/api',
  web: 'http://localhost:5001/api',
  default: 'http://localhost:5001/api',
});

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Authentication endpoints
export const authService = {
  login: async (credentials: { email: string; password: string }) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },
  register: async (userData: {
    name: string;
    email: string;
    phone: string;
    bloodGroup: string;
    role: string;
    password: string;
  }) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },
};

// Requests endpoints
export const requestService = {
  getRequests: async () => {
    const response = await api.get('/requests');
    return response.data;
  },
  createRequest: async (requestData: any) => {
    const response = await api.post('/requests', requestData);
    return response.data;
  },
};

export default api;
