// Dashboard page: calculates metrics from GET /requests and GET /hospitals
import { useState, useEffect } from "react";
import api from "../services/api";
import type { BloodRequest, Hospital } from "../types/api";
import {
  ClipboardList,
  AlertCircle,
  GitMerge,
  ShieldCheck,
} from "lucide-react";

const statuses: RequestStatus[] = [
  "open",
  "matching",
  "partially_fulfilled",
  "fulfilled",
  "expired",
  "cancelled",
];

const statusColors: Record<RequestStatus, string> = {
  open: "bg-blue-500",
  matching: "bg-amber-500",
  partially_fulfilled: "bg-orange-500",
  fulfilled: "bg-emerald-500",
  expired: "bg-red-500",
  cancelled: "bg-slate-500",
};

const humanizeStatus = (s: RequestStatus): string =>
  s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const urgencyColors: Record<RequestUrgency, string> = {
  critical: "bg-red-100 text-red-700",
  urgent: "bg-amber-100 text-amber-700",
  normal: "bg-blue-100 text-blue-700",
};

export default function DashboardPage() {
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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

  const totalRequests = requests.length;
  const openRequests = requests.filter((r) => r.status === "open").length;
  const matchingRequests = requests.filter((r) => r.status === "matching").length;
  const totalHospitals = hospitals.length;
  const verifiedHospitals = hospitals.filter((h) => h.isVerified === true).length;

  const urgencyCounts = {
    critical: 0,
    urgent: 0,
    normal: 0,
  } as Record<RequestUrgency, number>;
  for (const r of requests) {
    if (r.urgency === "critical" || r.urgency === "urgent" || r.urgency === "normal") {
      urgencyCounts[r.urgency]++;
    }
  }

  const statusCounts = statuses.map((s) => ({
    status: s,
    count: requests.filter((r) => r.status === s).length,
  }));

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Dashboard</h2>

      {loading && <div className="text-sm text-[var(--color-muted)]">Loading...</div>}
      {error && (
        <div className="card p-4 bg-red-50 text-red-700 text-sm">{error}</div>
      )}

      {!loading && !error && (
        <>
          {/* Top row: 4 stat cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total Requests"
              value={totalRequests}
              icon={<ClipboardList className="w-5 h-5" />}
              iconBg="bg-blue-100"
              iconColor="text-blue-600"
            />
            <StatCard
              label="Open"
              value={openRequests}
              icon={<AlertCircle className="w-5 h-5" />}
              iconBg="bg-emerald-100"
              iconColor="text-emerald-600"
            />
            <StatCard
              label="Matching"
              value={matchingRequests}
              icon={<GitMerge className="w-5 h-5" />}
              iconBg="bg-amber-100"
              iconColor="text-amber-600"
            />
            <StatCard
              label="Verified Hospitals"
              value={verifiedHospitals}
              icon={<ShieldCheck className="w-5 h-5" />}
              iconBg="bg-purple-100"
              iconColor="text-purple-600"
            />
          </div>

          {/* Requests by Status & Requests by Urgency side by side */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Requests by Status */}
            <div className="card p-5 space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-heading)]">Requests by Status</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {statusCounts.map(({ status, count }) => (
                  <div key={status} className="flex items-center gap-3 text-sm">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${statusColors[status]}`}
                      aria-hidden="true"
                    />
                    <span className="text-[var(--color-muted)]">{humanizeStatus(status)}</span>
                    <span className="ml-auto font-semibold text-[var(--color-heading)]">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Requests by Urgency */}
            <div className="card p-5 space-y-4">
              <h3 className="text-lg font-semibold text-[var(--color-heading)]">Requests by Urgency</h3>
              <div className="flex flex-wrap gap-2">
                {(["critical", "urgent", "normal"] as RequestUrgency[]).map((u) => (
                  <span
                    key={u}
                    className={`badge ${urgencyColors[u]}`}
                  >
                    {u.charAt(0).toUpperCase() + u.slice(1)}: {urgencyCounts[u]}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Hospitals summary */}
          <div className="card p-5">
            <h3 className="text-lg font-semibold text-[var(--color-heading)] mb-3">Hospitals</h3>
            <div className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <span className="text-[var(--color-muted)]">Total</span>
                <div className="text-2xl font-bold text-[var(--color-heading)]">{totalHospitals}</div>
              </div>
              <div>
                <span className="text-[var(--color-muted)]">Verified</span>
                <div className="text-2xl font-bold text-[var(--color-primary)]">{verifiedHospitals}</div>
              </div>
            </div>
          </div>

          {/* Caption */}
          <p className="text-xs text-[var(--color-muted)]">
            Calculated from the data returned by GET /requests and GET /hospitals.
          </p>
        </>
      )}

      {!loading && !error && requests.length === 0 && hospitals.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No data available.
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  iconBg,
  iconColor,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[var(--color-muted)] truncate">{label}</p>
          <p className="mt-1 text-3xl font-bold text-[var(--color-heading-deep)]">{value}</p>
        </div>
        <div className={`flex-shrink-0 w-10 h-10 rounded-full ${iconBg} flex items-center justify-center ${iconColor}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

type RequestStatus = BloodRequest["status"];
type RequestUrgency = BloodRequest["urgency"];
