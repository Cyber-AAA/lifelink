// Donors page: table of P2P donors from GET /donors only
import { useState, useEffect } from "react";
import api from "../services/api";
import type { Donor } from "../types/api";

export default function DonorsPage() {
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadDonors = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/donors");
        const result = res.data as { success: boolean; data: Donor[] };
        if (result.success) setDonors(result.data);
        else setError("Failed to load donors");
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Network error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    loadDonors();
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-900">Donors</h2>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
      {error && (
        <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">
          {error}
        </div>
      )}
      {!loading && !error && donors.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No donors found.
        </div>
      )}

      {!loading && !error && donors.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Name</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Blood Group</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Eligible</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Total Donations</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Response Score</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Last Donation</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-700">Distance (km)</th>
                </tr>
              </thead>
              <tbody>
                {donors.map((d) => (
                  <tr key={d.id} className="border-b border-gray-100">
                    <td className="px-3 py-2 text-gray-900">{d.name}</td>
                    <td className="px-3 py-2 text-gray-700">{d.bloodGroup}</td>
                    <td className="px-3 py-2 text-gray-700">
                      {d.isEligible ? "Yes" : "No"}
                    </td>
                    <td className="px-3 py-2 text-gray-700">
                      {d.totalDonations}
                    </td>
                    <td className="px-3 py-2 text-gray-700">
                      {d.responseScore}
                    </td>
                    <td className="px-3 py-2 text-gray-700">
                      {d.lastDonationDate ?? "-"}
                    </td>
                    <td className="text-right px-3 py-2 text-gray-700">
                      {d.distanceKm ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500">
            Data returned by GET /donors. Names are masked by the backend.
          </p>
        </>
      )}
    </div>
  );
}
