// Demo data only. Not from the backend.
import type { PendingHospital, ManagedUser, FraudFlag } from "./types";

export const pendingHospitals: PendingHospital[] = [
  {
    id: "hosp_pending_1",
    name: "Riverside Community Hospital",
    licenseNumber: "HOSP-2026-014",
    address: "42 River Road, North District",
    contactPhone: "+1-555-0142",
    submittedAt: "2026-11-02T09:15:00.000Z",
  },
  {
    id: "hosp_pending_2",
    name: "Greenfield Medical Center",
    licenseNumber: "HOSP-2026-027",
    address: "7 Meadow Lane, Greenfield",
    contactPhone: "+1-555-0177",
    submittedAt: "2026-11-08T14:40:00.000Z",
  },
  {
    id: "hosp_pending_3",
    name: "St. Aurora Blood Bank",
    licenseNumber: "HOSP-2026-031",
    address: "210 Aurora Street, Old Town",
    contactPhone: "+1-555-0110",
    submittedAt: "2026-11-15T11:05:00.000Z",
  },
  {
    id: "hosp_pending_4",
    name: "Lakeshore General Hospital",
    licenseNumber: "HOSP-2026-045",
    address: "88 Lakeview Drive, East Shore",
    contactPhone: "+1-555-0188",
    submittedAt: "2026-11-21T16:30:00.000Z",
  },
  {
    id: "hosp_pending_5",
    name: "Hillcrest Trauma Center",
    licenseNumber: "HOSP-2026-052",
    address: "5 Summit Avenue, Hillcrest",
    contactPhone: "+1-555-0163",
    submittedAt: "2026-11-27T08:50:00.000Z",
  },
];

export const managedUsers: ManagedUser[] = [
  {
    id: "usr_demo_1",
    name: "Sarah Jenkins",
    email: "sarah.jenkins@example.com",
    role: "requester",
    bloodGroup: "B+",
    isBanned: false,
  },
  {
    id: "usr_demo_2",
    name: "Alex Rivera",
    email: "alex.rivera@example.com",
    role: "donor",
    bloodGroup: "O-",
    isBanned: false,
  },
  {
    id: "usr_demo_3",
    name: "Mei Tanaka",
    email: "mei.tanaka@example.com",
    role: "hospital_admin",
    bloodGroup: "A+",
    isBanned: false,
  },
  {
    id: "usr_demo_4",
    name: "Omar Haddad",
    email: "omar.haddad@example.com",
    role: "donor",
    bloodGroup: "AB-",
    isBanned: true,
  },
  {
    id: "usr_demo_5",
    name: "Priya Nair",
    email: "priya.nair@example.com",
    role: "requester",
    bloodGroup: "A-",
    isBanned: false,
  },
];

export const fraudFlags: FraudFlag[] = [
  {
    id: "flag_1",
    rule: "Same phone created more than 3 requests in one day",
    severity: "high",
    subject: "usr_demo_4",
    detail: "Phone +1-555-0199 created 5 requests within 24 hours.",
    flaggedAt: "2026-11-19T22:10:00.000Z",
  },
  {
    id: "flag_2",
    rule: "Request from unverified hospital",
    severity: "medium",
    subject: "hosp_pending_2",
    detail: "Greenfield Medical Center posted a request before verification.",
    flaggedAt: "2026-11-22T13:25:00.000Z",
  },
  {
    id: "flag_3",
    rule: "Donor accepted but did not show up more than 3 times",
    severity: "high",
    subject: "usr_demo_4",
    detail: "Donor accepted 4 requests and never confirmed donation.",
    flaggedAt: "2026-11-25T10:45:00.000Z",
  },
  {
    id: "flag_4",
    rule: "Same phone created more than 3 requests in one day",
    severity: "low",
    subject: "usr_demo_5",
    detail: "Phone +1-555-0164 created 4 requests within 24 hours.",
    flaggedAt: "2026-11-28T18:05:00.000Z",
  },
];