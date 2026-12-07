// Requests page: fetches and displays blood requests with filters
import { useState, useEffect } from "react";
import api from "../services/api";
import type { BloodRequest, BloodGroup } from "../types/api";

const statusColor = (status: string) => {
  switch (status) {
    case "open": return "badge-blue";
    case "matching": return "badge-amber";
    case "fulfilled": return "badge-green";
    case "expired": return "badge-red";
    case "cancelled": return "badge-grey";
    case "partially_fulfilled": return "badge-orange";
    default: return "badge-grey";
  }
};

const urgencyColor = (urgency: string) => {
  switch (urgency) {
    case "critical": return "badge-red";
    case "urgent": return "badge-amber";
    default: return "badge-blue";
  }
};

const humanizeStatus = (s: string) =>
  s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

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

  const filterClass =
    "border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-heading)] bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Blood Requests</h2>
        <p className="text-sm text-[var(--color-muted)]">{total} total requests</p>
      </div>
      <div className="flex gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={filterClass}
        >
          <option value="">All Statuses</option>
          {statusOptions.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={bloodFilter}
          onChange={(e) => setBloodFilter(e.target.value)}
          className={filterClass}
        >
          <option value="">All Blood Groups</option>
          {bloodGroups.map((bg) => (
            <option key={bg} value={bg}>{bg}</option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          Loading requests...
        </div>
      )}

      {error && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          {error}
        </div>
      )}

      {!loading && !error && requests.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No requests found.
        </div>
      )}

      {!loading && !error && requests.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Hospital</th>
                <th>Blood Group</th>
                <th>Units</th>
                <th>Urgency</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50">
                  <td className="font-medium text-[var(--color-heading)]">
                    {req.patientName}
                  </td>
                  <td className="text-[var(--color-muted)]">
                    {req.hospitalName}
                  </td>
                  <td className="text-[var(--color-heading)]">
                    <span className="badge badge-blue">{req.bloodGroup}</span>
                  </td>
                  <td className="text-[var(--color-muted)]">{req.unitsNeeded}</td>
                  <td>
                    <span className={`badge ${urgencyColor(req.urgency)}`}>
                      {req.urgency}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${statusColor(req.status)}`}>
                      {humanizeStatus(req.status)}
                    </span>
                  </td>
                  <td className="text-[var(--color-muted)]">
                    {new Date(req.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
