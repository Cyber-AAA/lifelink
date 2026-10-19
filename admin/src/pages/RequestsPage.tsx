// Requests page: fetches and displays blood requests with filters
import { useState, useEffect } from "react";
import api from "../services/api";
import type { BloodRequest, BloodGroup } from "../types/api";

export default function RequestsPage() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [bloodFilter, setBloodFilter] = useState("");

  useEffect(() => {
    const fetchRequests = async () => {
      setLoading(true);
      setError(null);
      try {
        const params: Record<string, string> = {};
        if (statusFilter) params.status = statusFilter;
        if (bloodFilter) params.bloodGroup = bloodFilter;
        const res = await api.get("/requests", { params });
        const result = res.data as { success: boolean; total: number; data: BloodRequest[] };
        if (result.success) {
          setRequests(result.data);
          setTotal(result.total ?? result.data.length);
        } else {
          setError("Failed to load requests");
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Network error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, [statusFilter, bloodFilter]);

  const bloodGroups: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const statusOptions = ["open", "matching", "fulfilled"];

  const urgencyColor = (urgency: string) => {
    switch (urgency) {
      case "critical": return "bg-red-100 text-red-800";
      case "urgent": return "bg-amber-100 text-amber-800";
      default: return "bg-blue-50 text-blue-700";
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "open": return "bg-green-100 text-green-800";
      case "matching": return "bg-yellow-100 text-yellow-800";
      case "fulfilled": return "bg-emerald-100 text-emerald-800";
      case "expired": return "bg-gray-200 text-gray-700";
      case "cancelled": return "bg-rose-100 text-rose-800";
      case "partially_fulfilled": return "bg-sky-100 text-sky-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-gray-900">Blood Requests</h2>
          <p className="text-sm text-gray-500">{total} total requests</p>
        </div>
        <div className="flex gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            {statusOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={bloodFilter}
            onChange={(e) => setBloodFilter(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Blood Groups</option>
            {bloodGroups.map((bg) => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
        </div>
      </div>

      {loading && (
        <div className="text-sm text-gray-500">Loading requests...</div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>
      )}

      {!loading && !error && requests.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">No requests found.</div>
      )}

      {!loading && !error && requests.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-gray-700 font-medium">
              <tr>
                <th className="text-left px-4 py-3">Patient</th>
                <th className="text-left px-4 py-3">Hospital</th>
                <th className="text-left px-4 py-3">Blood Group</th>
                <th className="text-left px-4 py-3">Units</th>
                <th className="text-left px-4 py-3">Urgency</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{req.patientName}</td>
                  <td className="px-4 py-3 text-gray-600">{req.hospitalName}</td>
                  <td className="px-4 py-3 text-gray-900">{req.bloodGroup}</td>
                  <td className="px-4 py-3 text-gray-600">{req.unitsNeeded}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${urgencyColor(req.urgency)}`}>
                      {req.urgency}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusColor(req.status)}`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{new Date(req.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
