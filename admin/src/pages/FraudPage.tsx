// Fraud flags page using mock data only (no API call)
import { useState } from "react";
import DemoBanner from "../components/DemoBanner";
import { fraudFlags } from "../mock/data";
import type { FraudFlag } from "../mock/types";

type SeverityFilter = "all" | "high" | "medium" | "low";

export default function FraudPage() {
  // Copy the mock data into local state so rows can be dismissed
  const [flags, setFlags] = useState<FraudFlag[]>(fraudFlags.map((f) => ({ ...f })));
  const [filter, setFilter] = useState<SeverityFilter>("all");

  // Remove only the dismissed row from local state
  const dismissFlag = (id: string) => {
    setFlags((prev) => prev.filter((f) => f.id !== id));
  };

  // Restore the original mock data
  const resetAll = () => {
    setFlags(fraudFlags.map((f) => ({ ...f })));
    setFilter("all");
  };

  // Only show rows matching the chosen severity filter
  const visibleFlags = flags.filter((f) => {
    if (filter === "all") return true;
    return f.severity === filter;
  });

  // Small coloured badge for High / Medium / Low severity
  const SeverityBadge = ({ severity }: { severity: FraudFlag["severity"] }) => {
    const style =
      severity === "high"
        ? "bg-red-100 text-red-800"
        : severity === "medium"
          ? "bg-amber-100 text-amber-800"
          : "bg-blue-100 text-blue-800";
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${style}`}>
        {severity}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <DemoBanner />
      <h2 className="text-2xl font-semibold text-gray-900">Fraud Flags</h2>
      <p className="text-sm text-gray-500">
        Rules shown are examples. Real detection is not implemented in the backend yet.
      </p>

      <div className="flex justify-end gap-2 mb-4">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as SeverityFilter)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
        >
          <option value="all">All</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          onClick={resetAll}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Reset
        </button>
      </div>

      {visibleFlags.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No fraud flags.
        </div>
      )}

      {visibleFlags.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left px-3 py-2 font-medium text-gray-700">Rule</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Severity</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Subject</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Detail</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Flagged</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleFlags.map((f) => (
                <tr key={f.id} className="border-b border-gray-100">
                  <td className="px-3 py-2 text-gray-900">{f.rule}</td>
                  <td className="px-3 py-2">
                    <SeverityBadge severity={f.severity} />
                  </td>
                  <td className="px-3 py-2 text-gray-700">{f.subject}</td>
                  <td className="px-3 py-2 text-gray-700">{f.detail}</td>
                  <td className="px-3 py-2 text-gray-700">
                    {new Date(f.flaggedAt).toLocaleString()}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => dismissFlag(f.id)}
                      className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                    >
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
