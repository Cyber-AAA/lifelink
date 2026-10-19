import axios from 'axios';
import { Storage } from './storage';

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5001/api';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auto attach JWT token
api.interceptors.request.use(async (config) => {
  const token = await Storage.getItem('lifelink_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Initial In-Memory / Fallback Datasets ───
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
