// shared/types.ts — ALL three team members import from here

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type UserRole = 'donor' | 'requester' | 'hospital_admin' | 'admin';
export type Urgency = 'critical' | 'urgent' | 'normal';
export type RequestStatus = 'open' | 'matching' | 'partially_fulfilled'
                          | 'fulfilled' | 'expired' | 'cancelled';
export type ResponseStatus = 'notified' | 'accepted' | 'declined' | 'donated' | 'no_response';
export type NotificationChannel = 'push' | 'sms' | 'in_app';
export type ChatPermission = 'all' | 'accepted_only';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  bloodGroup: BloodGroup;
  isEligible: boolean;
  isVerified: boolean;
  totalDonations: number;
  responseScore: number;
  lastDonationDate: string | null;
  isAvailableP2P?: boolean;
  chatPermission?: ChatPermission;
  createdAt: string;
}

export interface Hospital {
  id: string;
  name: string;
  licenseNumber: string;
  address: string;
  isVerified: boolean;
  contactPhone: string;
  verifiedAt: string | null;
  latitude?: number;
  longitude?: number;
  distanceKm?: number;
  stock?: Record<string, number>;
}

export interface BloodRequest {
  id: string;
  requesterId: string;
  hospitalId?: string;
  locationName?: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  urgency: Urgency;
  status: RequestStatus;
  patientName: string;
  notes?: string;
  chatPermission?: ChatPermission;
  expiresAt?: string;
  createdAt: string;
}

export interface RequestResponse {
  id: string;
  requestId: string;
  donorId: string;
  status: ResponseStatus;
  qrConfirmationCode?: string;
  donationConfirmed: boolean;
  respondedAt: string | null;
  confirmedAt: string | null;
}

export interface DonationHistory {
  id: string;
  donorId: string;
  requestId: string;
  hospitalId: string;
  donationDate: string;
  units: number;
  certificateUrl?: string;
  qrCode?: string;
}

export interface BloodStock {
  id: string;
  hospitalId: string;
  bloodGroup: BloodGroup;
  unitsAvailable: number;
  lastUpdated: string;
}

export interface DonationCamp {
  id: string;
  title: string;
  organizer: string;
  address: string;
  startTime: string;
  endTime: string;
  maxRegistrations: number;
  currentRegistrations: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  channel: NotificationChannel;
  isRead: boolean;
  data?: Record<string, unknown>;
  sentAt: string;
}

export interface Badge {
  id: string;
  userId: string;
  badgeType: string;
  earnedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number;
  page: number;
  limit: number;
}

export interface ChatMessage {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string;
  message: string;
  createdAt: string;
}

export interface P2PDonorListing {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  isEligible: boolean;
  responseScore: number;
  totalDonations: number;
  isAvailableP2P: boolean;
  distanceKm?: number;
  area?: string;
}

