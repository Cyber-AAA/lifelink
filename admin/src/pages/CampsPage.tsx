// Camps page: table of donation camps from GET /camps only
import { useState, useEffect } from "react";
import api from "../services/api";
import type { Camp } from "../types/api";

export default function CampsPage() {
  const [camps, setCamps] = useState<Camp[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadCamps = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/camps");
        const result = res.data as { success: boolean; data: Camp[] };
        if (result.success) setCamps(result.data);
        else setError("Failed to load camps");
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Network error";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    loadCamps();
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-gray-900">Camps</h2>

      {loading && <div className="text-sm text-gray-500">Loading...</div>}
      {error && (
        <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">
          {error}
        </div>
      )}
      {!loading && !error && camps.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No camps found.
        </div>
      )}

      {!loading && !error && camps.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Title</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Organizer</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Address</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Start</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">End</th>
                  <th className="text-right px-3 py-2 font-medium text-gray-700">Registrations</th>
                </tr>
              </thead>
              <tbody>
                {camps.map((c) => (
                  <tr key={c.id} className="border-b border-gray-100">
                    <td className="px-3 py-2 text-gray-900">{c.title}</td>
                    <td className="px-3 py-2 text-gray-700">{c.organizer}</td>
                    <td className="px-3 py-2 text-gray-700">{c.address}</td>
                    <td className="px-3 py-2 text-gray-700">
                      {new Date(c.startTime).toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-gray-700">
                      {new Date(c.endTime).toLocaleString()}
                    </td>
                    <td className="text-right px-3 py-2 text-gray-900">
                      {c.currentRegistrations} / {c.maxRegistrations}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500">
            Data returned by GET /camps.
          </p>
        </>
      )}
    </div>
  );
}