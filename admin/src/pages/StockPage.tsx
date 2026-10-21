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

  // Compute sums across hospitals; missing stock/object = 0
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
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-900">Stock</h2>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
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
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Hospital</th>
                  {bloodGroups.map((bg) => (
                    <th key={bg} className="text-right px-3 py-2 font-medium text-gray-700">
                      {bg}
                    </th>
                  ))}
                  <th className="text-right px-3 py-2 font-medium text-gray-700">Total Units</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((h) => {
                  const rowTotal = bloodGroups.reduce(
                    (s, bg) => s + (h?.stock?.[bg] ?? 0),
                    0
                  );
                  return (
                    <tr key={h.id} className="border-b border-gray-100">
                      <td className="px-3 py-2 text-gray-900">{h.name}</td>
                      {bloodGroups.map((bg) => {
                        const val = h?.stock?.[bg] ?? 0;
                        const low = val <= 3;
                        return (
                          <td
                            key={bg}
                            className={`text-right px-3 py-2 ${low ? "text-red-600 font-semibold" : "text-gray-700"}`}
                          >
                            {val}
                          </td>
                        );
                      })}
                      <td className="text-right px-3 py-2 font-medium text-gray-900">
                        {rowTotal}
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-gray-300 font-semibold">
                  <td className="px-3 py-2 text-gray-900">Total</td>
                  {bloodGroups.map((bg) => (
                    <td key={bg} className="text-right px-3 py-2 text-gray-900">
                      {totalRow[bg]}
                    </td>
                  ))}
                  <td className="text-right px-3 py-2 text-gray-900">
                    {bloodGroups.reduce((s, bg) => s + totalRow[bg], 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500">
            Low stock = 3 units or fewer (UI rule, not set by the backend).
          </p>
          <p className="text-xs text-gray-500">
            Calculated from the data returned by GET /hospitals.
          </p>
        </>
      )}
    </div>
  );
}
