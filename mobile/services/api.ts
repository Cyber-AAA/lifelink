import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// In development:
// - Android Emulator uses 10.0.2.2
// - iOS Simulator / Web uses localhost
// - Production uses EXPO_PUBLIC_API_URL
const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  Platform.select({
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

// Attach JWT token from SecureStore to outgoing requests automatically
api.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('lifelink_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (_e) {
    // SecureStore might not be available on Web fallback
  }
  return config;
});

// Authentication Service
export const authService = {
  sendOtp: async (phone: string) => {
    const response = await api.post('/auth/otp/send', { phone });
    return response.data;
  },
  verifyOtp: async (phone: string, code: string) => {
    const response = await api.post('/auth/otp/verify', { phone, code });
    return response.data;
  },
  supabaseSync: async (userData: {
    id: string;
    email: string;
    name: string;
    phone?: string;
    bloodGroup?: string;
    role?: string;
  }) => {
    const response = await api.post('/auth/supabase-sync', userData);
    return response.data;
  },
};

// Requests Service
export const requestService = {
  getRequests: async (params?: { bloodGroup?: string; urgency?: string }) => {
    const response = await api.get('/requests', { params });
    return response.data;
  },
  getRequestById: async (id: string) => {
    const response = await api.get(`/requests/${id}`);
    return response.data;
  },
  createRequest: async (requestData: {
    bloodGroup: string;
    unitsNeeded: number;
    urgency: 'critical' | 'urgent' | 'normal';
    patientName: string;
    notes?: string;
    hospitalId?: string;
    locationName?: string;
    latitude?: number;
    longitude?: number;
    chatPermission?: 'all' | 'accepted_only';
  }) => {
    const response = await api.post('/requests', requestData);
    return response.data;
  },
  respondToRequest: async (requestId: string, status: 'accepted' | 'declined') => {
    // [M4] donorId is no longer sent — the server takes it from the authenticated JWT
    const response = await api.post(`/requests/${requestId}/respond`, { status });
    return response.data;
  },
  confirmDonation: async (requestId: string, qrCode: string) => {
    const response = await api.post(`/requests/${requestId}/confirm`, { qrCode });
    return response.data;
  },
};

// P2P Donors Service
export const donorService = {
  getDonors: async (params?: { lon?: number; lat?: number; bloodGroup?: string }) => {
    const response = await api.get('/donors', { params });
    return response.data;
  },
  updateAvailability: async (isAvailableP2P: boolean) => {
    const response = await api.put('/donors/availability', { isAvailableP2P });
    return response.data;
  },
  updateChatPermission: async (chatPermission: 'all' | 'accepted_only') => {
    const response = await api.put('/donors/chat-permission', { chatPermission });
    return response.data;
  },
};

// Hospitals Service
export const hospitalService = {
  getHospitals: async (params?: { lon?: number; lat?: number; bloodGroup?: string }) => {
    const response = await api.get('/hospitals', { params });
    return response.data;
  },
  getHospitalById: async (id: string) => {
    const response = await api.get(`/hospitals/${id}`);
    return response.data;
  },
  getHospitalStock: async (id: string) => {
    const response = await api.get(`/hospitals/${id}/stock`);
    return response.data;
  },
};

// Chat Service
export const chatService = {
  getChatHistory: async (requestId: string) => {
    const response = await api.get(`/chat/${requestId}`);
    return response.data;
  },
  sendMessage: async (requestId: string, message: string, senderName?: string) => {
    const response = await api.post(`/chat/${requestId}`, { message, senderName });
    return response.data;
  },
};

export default api;

