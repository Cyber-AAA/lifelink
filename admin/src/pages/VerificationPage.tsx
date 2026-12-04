// Hospital verification page using mock data
import { useState } from "react";
import DemoBanner from "../components/DemoBanner";
import { pendingHospitals } from "../mock/data";
import type { PendingHospital } from "../mock/types";

type HospitalWithStatus = PendingHospital & { status: "pending" | "approved" | "rejected" };

export default function VerificationPage() {
  const [hospitals, setHospitals] = useState<HospitalWithStatus[]>(
    pendingHospitals.map((h) => ({ ...h, status: "pending" }))
  );

  const updateStatus = (id: string, status: "approved" | "rejected") => {
    setHospitals((prev) =>
      prev.map((h) => (h.id === id ? { ...h, status } : h))
    );
  };

  const resetAll = () => {
    setHospitals((prev) => prev.map((h) => ({ ...h, status: "pending" })));
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const colors = {
      pending: "bg-amber-100 text-amber-800",
      approved: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800",
    };
    return (
      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${colors[status as keyof typeof colors] || "bg-gray-100 text-gray-800"}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      <DemoBanner />
      <h2 className="text-2xl font-semibold text-gray-900">Hospital Verification</h2>

      {hospitals.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No hospitals waiting for verification.
        </div>
      )}

      {hospitals.length > 0 && (
        <>
          <div className="flex justify-end mb-4">
            <button
              onClick={resetAll}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Reset All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Name</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">License</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Address</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Phone</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Submitted</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Status</th>
                  <th className="text-left px-3 py-2 font-medium text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((h) => (
                  <tr key={h.id} className="border-b border-gray-100">
                    <td className="px-3 py-2 text-gray-900">{h.name}</td>
                    <td className="px-3 py-2 text-gray-700">{h.licenseNumber}</td>
                    <td className="px-3 py-2 text-gray-700">{h.address}</td>
                    <td className="px-3 py-2 text-gray-700">{h.contactPhone}</td>
                    <td className="px-3 py-2 text-gray-700">
                      {new Date(h.submittedAt).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge status={h.status} />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        {h.status === "pending" && (
                          <>
                            <button
                              onClick={() => updateStatus(h.id, "approved")}
                              className="px-3 py-1 text-xs font-medium text-white bg-green-600 rounded hover:bg-green-700 transition-colors"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updateStatus(h.id, "rejected")}
                              className="px-3 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {h.status !== "pending" && (
                          <span className="text-xs text-gray-500 self-center">
                            {h.status === "approved" ? "Approved" : "Rejected"}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}