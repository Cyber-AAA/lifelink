// Reports page: calculates charts from GET /requests and GET /hospitals
import { useState, useEffect } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import api from "../services/api";
import type { BloodRequest, Hospital } from "../types/api";

// Fixed order of blood groups used by both charts
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
// Fixed order of statuses, show all six even if 0
const STATUSES = [
  "open",
  "matching",
  "partially_fulfilled",
  "fulfilled",
  "expired",
  "cancelled",
];

export default function ReportsPage() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch both endpoints in parallel (same pattern as DashboardPage)
    const loadReports = async () => {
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
          setError("Failed to load reports data");
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Network error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, []);

  // Chart 1 data: for each blood group, sum requested units and stock units
  const groupData = BLOOD_GROUPS.map((bg) => {
    // Requested = sum of unitsNeeded of requests with this blood group
    let requested = 0;
    for (const r of requests) {
      if (r.bloodGroup === bg) requested += r.unitsNeeded;
    }
    // In stock = sum of that group's stock across hospitals (missing = 0)
    let inStock = 0;
    for (const h of hospitals) {
      const stock = (h.stock ?? {}) as Record<string, number>;
      inStock += stock[bg] ?? 0;
    }
    return { name: bg, requested, inStock };
  });

  // Chart 2 data: count requests per urgency
  const urgencyData = [
    { name: "critical", value: requests.filter((r) => r.urgency === "critical").length },
    { name: "urgent", value: requests.filter((r) => r.urgency === "urgent").length },
    { name: "normal", value: requests.filter((r) => r.urgency === "normal").length },
  ];
  // Cell colors: red, amber, blue
  const URGENCY_COLORS = ["#F43F5E", "#F59E0B", "#2563EB"];

  // Chart 3 data: count requests per status (all six, even 0)
  const statusData = STATUSES.map((s) => ({
    name: s,
    count: requests.filter((r) => r.status === s).length,
  }));

  // Empty state: no requests and no hospitals
  const isEmpty = !loading && !error && requests.length === 0 && hospitals.length === 0;

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Reports</h2>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
      {error && (
        <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>
      )}
      {isEmpty && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No data available.
        </div>
      )}

      {!loading && !error && !isEmpty && (
        <>
<div className="grid gap-4 lg:grid-cols-2">
          {/* 1. Blood group: requested vs in stock (grouped bar) */}
          <div className="card p-5 space-y-3">
            <div>
              <h3 className="text-lg font-semibold text-[var(--color-heading)]">Blood group: units requested vs units in stock</h3>
              <p className="text-sm text-[var(--color-muted)]">Requested units vs in-stock units by blood group</p>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={groupData}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="requested" name="Requested" fill="#2563EB" />
                <Bar dataKey="inStock" name="In stock" fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* 2. Requests by urgency (pie) */}
          <div className="card p-5 space-y-3">
            <div>
              <h3 className="text-lg font-semibold text-[var(--color-heading)]">Requests by urgency</h3>
              <p className="text-sm text-[var(--color-muted)]">Distribution of request urgency</p>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={urgencyData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100}>
                  {urgencyData.map((entry, index) => (
                    <Cell key={entry.name} fill={URGENCY_COLORS[index]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Requests by status (bar, all six) */}
        <div className="card p-5 space-y-3">
          <div>
            <h3 className="text-lg font-semibold text-[var(--color-heading)]">Requests by status</h3>
            <p className="text-sm text-[var(--color-muted)]">Count of requests per status</p>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={statusData}>
              <XAxis dataKey="name" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" name="Requests" fill="#F43F5E" />
            </BarChart>
          </ResponsiveContainer>
        </div>

          {/* Caption */}
          <p className="text-xs text-gray-400">
            Calculated in the browser from the data returned by GET /requests and GET /hospitals.
          </p>
        </>
      )}
    </div>
  );
}