// Stock page: table of hospitals x blood groups from GET /hospitals only
import { useState, useEffect } from "react";
import api from "../services/api";
import type { Hospital, BloodGroup } from "../types/api";

const bloodGroups: BloodGroup[] = [
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-",
];

export default function StockPage() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/hospitals");
        const result = res.data as { success: boolean; data: Hospital[] };
        if (result.success) setHospitals(result.data);
        else setError("Failed to load hospitals");
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Network error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  const totalRow = bloodGroups.reduce<Record<BloodGroup, number>>(
    (acc, bg) => {
      acc[bg] = hospitals.reduce(
        (sum, h) => sum + (h?.stock?.[bg] ?? 0),
        0
      );
      return acc;
    },
    {} as Record<BloodGroup, number>
  );

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Stock</h2>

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
      {!loading && !error && hospitals.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No hospitals found.
        </div>
      )}

      {!loading && !error && hospitals.length > 0 && (
        <>
          <div className="card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Hospital</th>
                  {bloodGroups.map((bg) => (
                    <th key={bg} style={{ textAlign: "right" }}>
                      {bg}
                    </th>
                  ))}
                  <th style={{ textAlign: "right" }}>Total Units</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((h) => {
                  const rowTotal = bloodGroups.reduce(
                    (s, bg) => s + (h?.stock?.[bg] ?? 0),
                    0
                  );
                  return (
                    <tr key={h.id} className="hover:bg-slate-50">
                      <td className="font-medium text-[var(--color-heading)]">
                        {h.name}
                      </td>
                      {bloodGroups.map((bg) => {
                        const val = h?.stock?.[bg] ?? 0;
                        const low = val <= 3;
                        return (
                          <td key={bg} className="text-right">
                            {low ? (
                              <span className="badge badge-red">{val}</span>
                            ) : (
                              <span className="text-[var(--color-muted)]">{val}</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="text-right font-medium text-[var(--color-heading)]">
                        {rowTotal}
                      </td>
                    </tr>
                  );
                })}
                <tr className="font-semibold text-[var(--color-heading)]">
                  <td>Total</td>
                  {bloodGroups.map((bg) => (
                    <td key={bg} className="text-right">
                      {totalRow[bg]}
                    </td>
                  ))}
                  <td className="text-right">
                    {bloodGroups.reduce((s, bg) => s + totalRow[bg], 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            Low stock = 3 units or fewer (UI rule, not set by the backend).
          </p>
          <p className="text-xs text-[var(--color-muted)]">
            Calculated from the data returned by GET /hospitals.
          </p>
        </>
      )}
    </div>
  );
}
