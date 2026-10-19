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
        <h2 className="text-2xl font-semibold text-gray-900">Hospitals</h2>
        <p className="text-sm text-gray-500">
          {hospitals.length} verified hospitals
        </p>
      </div>

      {loading && (
        <div className="text-sm text-gray-500">Loading hospitals...</div>
      )}

      {error && (
        <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {!loading && !error && hospitals.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No hospitals found.
        </div>
      )}

      {!loading && !error && hospitals.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {hospitals.map((h) => (
            <div
              key={h.id}
              className="rounded-xl border border-gray-200 shadow-sm p-5 bg-white space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {h.name}
                  </h3>
                  <p className="text-sm text-gray-500">{h.address}</p>
                </div>
                {h.isVerified && (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                    Verified
                  </span>
                )}
              </div>

              <div className="text-sm text-gray-600 space-y-1">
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
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        isLow
                          ? "bg-red-100 text-red-800"
                          : "bg-blue-50 text-blue-700"
                      }`}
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
