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
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Donors</h2>

      {loading && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          Loading...
        </div>
      )}
      {error && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          {error}
        </div>
      )}
      {!loading && !error && donors.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No donors found.
        </div>
      )}

      {!loading && !error && donors.length > 0 && (
        <>
          <div className="card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Blood Group</th>
                  <th>Eligible</th>
                  <th>Total Donations</th>
                  <th>Response Score</th>
                  <th>Last Donation</th>
                  <th style={{ textAlign: "right" }}>Distance (km)</th>
                </tr>
              </thead>
              <tbody>
                {donors.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="font-medium text-[var(--color-heading)]">
                      {d.name}
                    </td>
                    <td>
                      <span className="badge badge-blue">{d.bloodGroup}</span>
                    </td>
                    <td>
                      <span className={`badge ${d.isEligible ? "badge-green" : "badge-grey"}`}>
                        {d.isEligible ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="text-[var(--color-muted)]">
                      {d.totalDonations}
                    </td>
                    <td className="text-[var(--color-muted)]">
                      {d.responseScore}
                    </td>
                    <td className="text-[var(--color-muted)]">
                      {d.lastDonationDate ?? "-"}
                    </td>
                    <td className="text-right text-[var(--color-muted)]">
                      {d.distanceKm ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            Data returned by GET /donors. Names are masked by the backend.
          </p>
        </>
      )}
    </div>
  );
}
