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
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Camps</h2>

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
      {!loading && !error && camps.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No camps found.
        </div>
      )}

      {!loading && !error && camps.length > 0 && (
        <>
          <div className="card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Organizer</th>
                  <th>Address</th>
                  <th>Start</th>
                  <th>End</th>
                  <th style={{ textAlign: "right" }}>Registrations</th>
                </tr>
              </thead>
              <tbody>
                {camps.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="font-medium text-[var(--color-heading)]">
                      {c.title}
                    </td>
                    <td className="text-[var(--color-muted)]">{c.organizer}</td>
                    <td className="text-[var(--color-muted)]">{c.address}</td>
                    <td className="text-[var(--color-muted)]">
                      {new Date(c.startTime).toLocaleString()}
                    </td>
                    <td className="text-[var(--color-muted)]">
                      {new Date(c.endTime).toLocaleString()}
                    </td>
                    <td className="text-right text-[var(--color-heading)]">
                      {c.currentRegistrations} / {c.maxRegistrations}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[var(--color-muted)]">
            Data returned by GET /camps.
          </p>
        </>
      )}
    </div>
  );
}
