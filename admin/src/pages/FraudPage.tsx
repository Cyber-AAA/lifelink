// Fraud flags page using mock data only (no API call)
import { useState } from "react";
import DemoBanner from "../components/DemoBanner";
import { fraudFlags } from "../mock/data";
import type { FraudFlag } from "../mock/types";

type SeverityFilter = "all" | "high" | "medium" | "low";

export default function FraudPage() {
  const [flags, setFlags] = useState<FraudFlag[]>(fraudFlags.map((f) => ({ ...f })));
  const [filter, setFilter] = useState<SeverityFilter>("all");

  const dismissFlag = (id: string) => {
    setFlags((prev) => prev.filter((f) => f.id !== id));
  };

  const resetAll = () => {
    setFlags(fraudFlags.map((f) => ({ ...f })));
    setFilter("all");
  };

  const visibleFlags = flags.filter((f) => {
    if (filter === "all") return true;
    return f.severity === filter;
  });

  const filterClass =
    "border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-heading)] bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-6">
      <DemoBanner />
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Fraud Flags</h2>
      <p className="text-sm text-[var(--color-muted)]">
        Rules shown are examples. Real detection is not implemented in the backend yet.
      </p>

      <div className="flex justify-end gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value as SeverityFilter)} className={filterClass}>
          <option value="all">All</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button onClick={resetAll} className="btn btn-primary bg-white text-[var(--color-heading)] border border-[var(--color-border)] hover:bg-slate-50">
          Reset
        </button>
      </div>

      {visibleFlags.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No fraud flags.
        </div>
      )}

      {visibleFlags.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Severity</th>
                <th>Subject</th>
                <th>Detail</th>
                <th>Flagged</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleFlags.map((f) => (
                <tr key={f.id}>
                  <td className="font-medium text-[var(--color-heading)]">{f.rule}</td>
                  <td>
                    <span
                      className={`badge ${
                        f.severity === "high"
                          ? "badge-red"
                          : f.severity === "medium"
                          ? "badge-amber"
                          : "badge-blue"
                      }`}
                    >
                      {f.severity}
                    </span>
                  </td>
                  <td className="text-[var(--color-muted)]">{f.subject}</td>
                  <td className="text-[var(--color-muted)]">{f.detail}</td>
                  <td className="text-[var(--color-muted)]">
                    {new Date(f.flaggedAt).toLocaleString()}
                  </td>
                  <td>
                    <button onClick={() => dismissFlag(f.id)} className="btn btn-danger text-xs">
                      Dismiss
                    </button>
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