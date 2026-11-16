// Dashboard page: calculates metrics from GET /requests and GET /hospitals
import { useState, useEffect } from "react";
import api from "../services/api";
import type { BloodRequest, Hospital } from "../types/api";

export default function DashboardPage() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch both endpoints in parallel
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [reqRes, hospRes] = await Promise.all([
          api.get("/requests"),
          api.get("/hospitals"),
        ]);
        const reqResult = reqRes.data as { success: boolean; data: BloodRequest[] };
        const hospResult = hospRes.data as { success: boolean; data: Hospital[] };
        if (reqResult.success && hospResult.success) {
          setRequests(reqResult.data);
          setHospitals(hospResult.data);
        } else {
          setError("Failed to load dashboard data");
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Network error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // 1. Total requests
  const totalRequests = requests.length;

  // 2. Requests by status (show all six, even 0)
  const statuses: string[] = ["open", "matching", "partially_fulfilled", "fulfilled", "expired", "cancelled"];

  // 3. Requests by urgency
  const urgencyCounts = {
    critical: 0,
    urgent: 0,
    normal: 0,
  };
  for (const r of requests) {
    if (r.urgency === "critical" || r.urgency === "urgent" || r.urgency === "normal") {
      urgencyCounts[r.urgency]++;
    }
  }

  // 4. Hospitals: total and verified count
  const totalHospitals = hospitals.length;
  const verifiedHospitals = hospitals.filter((h) => h.isVerified === true).length;

  // 5. Total units in stock: sum all values in hospital.stock (missing = 0)
  let totalUnits = 0;
  for (const h of hospitals) {
    const stock = h.stock ?? {};
    for (const bg of ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const) {
      totalUnits += (stock[bg] as number | undefined) ?? 0;
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-gray-900">Dashboard</h2>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
      {error && (
        <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>
      )}

      {!loading && !error && (
        <>
          {/* 1. Total requests */}
          <div className="rounded-xl border border-gray-200 shadow-sm p-5 bg-white">
            <h3 className="text-lg font-semibold text-gray-900">Total Requests</h3>
            <p className="text-3xl font-bold text-blue-700">{totalRequests}</p>
          </div>

          {/* 2. Requests by status */}
          <div className="rounded-xl border border-gray-200 shadow-sm p-5 bg-white space-y-2">
            <h3 className="text-lg font-semibold text-gray-900">Requests by Status</h3>
            <div className="grid grid-cols-3 gap-2 text-sm">
              {statuses.map((s) => {
                const count = requests.filter((r) => r.status === s).length;
                return (
                  <div key={s} className="rounded-lg bg-gray-50 px-3 py-2">
                    <span className="font-medium capitalize">{s}</span>: {count}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Requests by urgency */}
          <div className="rounded-xl border border-gray-200 shadow-sm p-5 bg-white space-y-2">
            <h3 className="text-lg font-semibold text-gray-900">Requests by Urgency</h3>
            <div className="flex gap-3 text-sm">
              <div className="rounded-lg bg-red-50 px-3 py-2 text-red-800 font-medium">
                Critical: {urgencyCounts.critical}
              </div>
              <div className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800 font-medium">
                Urgent: {urgencyCounts.urgent}
              </div>
              <div className="rounded-lg bg-blue-50 px-3 py-2 text-blue-800 font-medium">
                Normal: {urgencyCounts.normal}
              </div>
            </div>
          </div>

          {/* 4. Hospitals */}
          <div className="rounded-xl border border-gray-200 shadow-sm p-5 bg-white space-y-2">
            <h3 className="text-lg font-semibold text-gray-900">Hospitals</h3>
            <p className="text-sm text-gray-600">Total: {totalHospitals} | Verified: {verifiedHospitals}</p>
          </div>

          {/* 5. Total units in stock */}
          <div className="rounded-xl border border-gray-200 shadow-sm p-5 bg-white">
            <h3 className="text-lg font-semibold text-gray-900">Total Units in Stock</h3>
            <p className="text-3xl font-bold text-emerald-700">{totalUnits}</p>
          </div>

          {/* Caption */}
          <p className="text-xs text-gray-400">
            Calculated from the data returned by GET /requests and GET /hospitals.
          </p>
        </>
      )}

      {!loading && !error && requests.length === 0 && hospitals.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No data available.
        </div>
      )}
    </div>
  );
}
