import type { BloodGroup } from "../types/api";

export interface PendingHospital {
  id: string;
  name: string;
  licenseNumber: string;
  address: string;
  contactPhone: string;
  submittedAt: string;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: "donor" | "requester" | "hospital_admin";
  bloodGroup: BloodGroup;
  isBanned: boolean;
}

export interface FraudFlag {
  id: string;
  rule: string;
  severity: "low" | "medium" | "high";
  subject: string;
  detail: string;
  flaggedAt: string;
}