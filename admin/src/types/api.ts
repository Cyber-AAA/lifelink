export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type RequestUrgency = "critical" | "urgent" | "normal";

export type RequestStatus =
  | "open"
  | "matching"
  | "partially_fulfilled"
  | "fulfilled"
  | "expired"
  | "cancelled";

export interface BloodRequest {
  id: string;
  requesterId: string;
  hospitalId: string;
  hospitalName: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  urgency: RequestUrgency;
  status: RequestStatus;
  patientName: string;
  notes: string;
  createdAt: string;
}

export interface Hospital {
  id: string;
  name: string;
  licenseNumber: string;
  address: string;
  isVerified: boolean;
  contactPhone: string;
  verifiedAt: string;
  stock: Record<BloodGroup, number>;
}

export interface ListResponse<T> {
  success: boolean;
  total?: number;
  data: T[];
}

export interface Camp {
  id: string;
  title: string;
  organizer: string;
  address: string;
  startTime: string;
  endTime: string;
  maxRegistrations: number;
  currentRegistrations: number;
}

export interface Donor {
  id: string;
  name: string;
  bloodGroup: BloodGroup;
  isEligible: boolean;
  totalDonations: number;
  responseScore: number;
  lastDonationDate?: string;
  distanceKm?: number;
}
