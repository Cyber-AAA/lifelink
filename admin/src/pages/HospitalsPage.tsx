// Hospitals page: fetches verified hospitals with stock chips
import { useState, useEffect } from "react";
import api from "../services/api";
import type { Hospital, BloodGroup } from "../types/api";

export default function HospitalsPage() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHospitals = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/hospitals");
        const result = res.data as { success: boolean; data: Hospital[] };
        if (result.success) {
          setHospitals(result.data);
        } else {
          setError("Failed to load hospitals");
        }
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Network error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    fetchHospitals();
  }, []);

  const bloodGroups: BloodGroup[] = [
    "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Hospitals</h2>
        <p className="text-sm text-[var(--color-muted)]">
          {hospitals.length} verified hospitals
        </p>
      </div>

      {loading && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          Loading hospitals...
        </div>
      )}

      {error && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          {error}
        </div>
      )}

      {!loading && !error && hospitals.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No hospitals found.
        </div>
      )}

      {!loading && !error && hospitals.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {hospitals.map((h) => (
            <div key={h.id} className="card p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-[var(--color-heading)]">
                    {h.name}
                  </h3>
                  <p className="text-sm text-[var(--color-muted)]">{h.address}</p>
                </div>
                {h.isVerified && (
                  <span className="badge badge-green">Verified</span>
                )}
              </div>

              <div className="text-sm text-[var(--color-muted)] space-y-1">
                <p>License: {h.licenseNumber}</p>
                <p>Phone: {h.contactPhone}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                {bloodGroups.map((bg) => {
                  const count = h.stock[bg] ?? 0;
                  const isLow = count <= 3;
                  return (
                    <span
                      key={bg}
                      className={`badge ${isLow ? "badge-red" : "badge-blue"}`}
                    >
                      {bg}: {count}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
