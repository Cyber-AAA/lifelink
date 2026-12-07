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
    const cls =
      status === "pending"
        ? "badge badge-amber"
        : status === "approved"
        ? "badge badge-green"
        : status === "rejected"
        ? "badge badge-red"
        : "badge badge-grey";
    return <span className={cls}>{status}</span>;
  };

  return (
    <div className="space-y-6">
      <DemoBanner />
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Hospital Verification</h2>

      {hospitals.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No hospitals waiting for verification.
        </div>
      )}

      {hospitals.length > 0 && (
        <>
          <div className="flex justify-end">
            <button
              onClick={resetAll}
              className="btn btn-primary bg-white text-[var(--color-heading)] border border-[var(--color-border)] hover:bg-slate-50"
            >
              Reset All
            </button>
          </div>
          <div className="card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>License</th>
                  <th>Address</th>
                  <th>Phone</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((h) => (
                  <tr key={h.id}>
                    <td className="font-medium text-[var(--color-heading)]">{h.name}</td>
                    <td className="text-[var(--color-muted)]">{h.licenseNumber}</td>
                    <td className="text-[var(--color-muted)]">{h.address}</td>
                    <td className="text-[var(--color-muted)]">{h.contactPhone}</td>
                    <td className="text-[var(--color-muted)]">
                      {new Date(h.submittedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <StatusBadge status={h.status} />
                    </td>
                    <td>
                      <div className="flex gap-2">
                        {h.status === "pending" && (
                          <>
                            <button
                              onClick={() => updateStatus(h.id, "approved")}
                              className="btn btn-primary text-xs"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => updateStatus(h.id, "rejected")}
                              className="btn btn-danger text-xs"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {h.status !== "pending" && (
                          <span className="text-xs text-[var(--color-muted)] self-center">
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