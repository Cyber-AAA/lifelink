import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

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
  }) ||
  'http://localhost:5001/api';

export const API_URL = BASE_URL;
export const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || BASE_URL.replace(/\/api\/?$/, '');
export const TOKEN_KEY = 'lifelink_token';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

export async function getStoredToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      // Ignore storage errors on web
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    // Ignore SecureStore errors
  }
}

export async function clearStoredToken(): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage errors on web
    }
    return;
  }
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Ignore SecureStore errors
  }
}

export const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Attach JWT token from storage to outgoing requests automatically
api.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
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
    const token = response.data?.data?.token;
    if (token) {
      await setStoredToken(token);
    }
    return response.data;
  },
  supabaseSync: async (
    supabaseAccessToken: string,
    profile?: {
      name?: string;
      phone?: string;
      bloodGroup?: string;
    }
  ) => {
    const response = await api.post(
      '/auth/supabase-sync',
      {
        name: profile?.name || 'LifeLink Member',
        bloodGroup: profile?.bloodGroup,
        phone: profile?.phone,
      },
      {
        headers: {
          Authorization: `Bearer ${supabaseAccessToken}`,
        },
      }
    );
    const token = response.data?.data?.token;
    if (token) {
      await setStoredToken(token);
    }
    return response.data;
  },
  logout: async () => {
    await clearStoredToken();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
  },
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  updateMe: async (updates: {
    name?: string;
    email?: string;
    phone?: string;
    bloodGroup?: string;
    isAvailableP2P?: boolean;
    chatPermission?: 'all' | 'accepted_only';
    latitude?: number;
    longitude?: number;
  }) => {
    const response = await api.patch('/auth/me', updates);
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

// Fallback datasets used when the API is temporarily unreachable
export const MOCK_REQUESTS = [
  {
    id: 'REQ-101',
    patientName: 'Ahmad Raza',
    hospitalName: 'NY Rajhansh Hospital',
    locationName: 'Main Emergency Wing, 3rd Floor',
    bloodGroup: 'O-',
    unitsNeeded: 3,
    unitsCollected: 1,
    urgency: 'critical',
    timeAgo: '12 mins ago',
    distanceKm: 1.4,
    notes: 'Urgent bypass surgery in progress. Universal donor O- desperately needed.',
    chatPermission: 'all',
    status: 'Matching',
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'REQ-102',
    patientName: 'Baby Fatima',
    hospitalName: 'Shifa International Hospital',
    locationName: 'Pediatric ICU, Room 204',
    bloodGroup: 'B+',
    unitsNeeded: 2,
    unitsCollected: 0,
    urgency: 'urgent',
    timeAgo: '24 mins ago',
    distanceKm: 2.8,
    notes: 'Thalassemia patient regular transfusion protocol.',
    chatPermission: 'accepted_only',
    status: 'Open',
    createdAt: new Date(Date.now() - 24 * 60 * 1000).toISOString(),
  },
  {
    id: 'REQ-103',
    patientName: 'Ali Hassan',
    hospitalName: 'Combined Military Hospital (CMH)',
    locationName: 'Trauma Center, Emergency Bay 4',
    bloodGroup: 'A+',
    unitsNeeded: 4,
    unitsCollected: 2,
    urgency: 'critical',
    timeAgo: '45 mins ago',
    distanceKm: 4.2,
    notes: 'Severe roadside accident with rapid hemoglobin loss.',
    chatPermission: 'all',
    status: 'Partially Fulfilled',
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
];

export const MOCK_DONORS = [
  {
    id: 'DONOR-1',
    name: 'Alex R.',
    bloodGroup: 'O-',
    distance: '0.9 km away',
    responseScore: '98%',
    totalDonations: 14,
    isAvailable: true,
    lastDonated: '3 months ago',
  },
  {
    id: 'DONOR-2',
    name: 'Zainab K.',
    bloodGroup: 'B+',
    distance: '1.6 km away',
    responseScore: '95%',
    totalDonations: 8,
    isAvailable: true,
    lastDonated: '5 months ago',
  },
  {
    id: 'DONOR-3',
    name: 'Hamza T.',
    bloodGroup: 'A+',
    distance: '2.1 km away',
    responseScore: '91%',
    totalDonations: 6,
    isAvailable: true,
    lastDonated: '2 months ago',
  },
  {
    id: 'DONOR-4',
    name: 'Dr. Sarah M.',
    bloodGroup: 'AB+',
    distance: '3.4 km away',
    responseScore: '99%',
    totalDonations: 22,
    isAvailable: true,
    lastDonated: '4 months ago',
  },
];

export const MOCK_HOSPITALS = [
  {
    id: 'HOSP-1',
    name: 'NY Rajhansh Central Hospital',
    address: 'Sector G-8/3, Medical Enclave',
    phone: '+92 51 9260011',
    distance: '1.2 km away',
    lat: 33.6938,
    lng: 73.0335,
    radarX: 130,
    radarY: 90,
    stock: {
      'O-': { units: 2, status: 'low' },
      'O+': { units: 18, status: 'in-stock' },
      'A+': { units: 12, status: 'in-stock' },
      'B+': { units: 15, status: 'in-stock' },
      'B-': { units: 0, status: 'out-of-stock' },
      'AB+': { units: 7, status: 'in-stock' },
    },
  },
  {
    id: 'HOSP-2',
    name: 'Shifa International Hospital',
    address: 'Pitras Bukhari Rd, H-8/4',
    phone: '+92 51 8463000',
    distance: '2.8 km away',
    lat: 33.6766,
    lng: 73.0768,
    radarX: 250,
    radarY: 150,
    stock: {
      'O-': { units: 0, status: 'out-of-stock' },
      'O+': { units: 24, status: 'in-stock' },
      'A+': { units: 8, status: 'in-stock' },
      'B+': { units: 9, status: 'in-stock' },
      'AB-': { units: 1, status: 'low' },
    },
  },
  {
    id: 'HOSP-3',
    name: 'Red Crescent Regional Blood Center',
    address: 'National HQ, Sector H-8',
    phone: '+92 51 9250404',
    distance: '3.5 km away',
    lat: 33.6844,
    lng: 73.0642,
    radarX: 80,
    radarY: 220,
    stock: {
      'O-': { units: 6, status: 'in-stock' },
      'O+': { units: 35, status: 'in-stock' },
      'A-': { units: 3, status: 'low' },
      'B-': { units: 2, status: 'low' },
    },
  },
];

export default api;

