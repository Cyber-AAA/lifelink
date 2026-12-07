// Users page with ban/unban using mock data (no API call)
import { useState } from "react";
import DemoBanner from "../components/DemoBanner";
import { managedUsers } from "../mock/data";
import type { ManagedUser } from "../mock/types";

type Filter = "all" | "active" | "banned";

export default function UsersPage() {
  const [users, setUsers] = useState<ManagedUser[]>(managedUsers.map((u) => ({ ...u })));
  const [filter, setFilter] = useState<Filter>("all");

  const toggleBan = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, isBanned: !u.isBanned } : u))
    );
  };

  const resetAll = () => {
    setUsers(managedUsers.map((u) => ({ ...u })));
    setFilter("all");
  };

  const visibleUsers = users.filter((u) => {
    if (filter === "active") return !u.isBanned;
    if (filter === "banned") return u.isBanned;
    return true;
  });

  const filterClass =
    "border border-[var(--color-border)] rounded-lg px-3 py-2 text-sm text-[var(--color-heading)] bg-white focus:outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <div className="space-y-6">
      <DemoBanner />
      <h2 className="text-3xl font-bold text-[var(--color-heading-deep)]">Users</h2>

      <div className="flex justify-end gap-2">
        <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className={filterClass}>
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
        </select>
        <button onClick={resetAll} className="btn btn-primary bg-white text-[var(--color-heading)] border border-[var(--color-border)] hover:bg-slate-50">
          Reset
        </button>
      </div>

      {visibleUsers.length === 0 && (
        <div className="card p-8 text-center text-[var(--color-muted)] text-sm">
          No users match this filter.
        </div>
      )}

      {visibleUsers.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Blood Group</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium text-[var(--color-heading)]">{u.name}</td>
                  <td className="text-[var(--color-muted)]">{u.email}</td>
                  <td className="text-[var(--color-muted)]">{u.role}</td>
                  <td className="text-[var(--color-muted)]">{u.bloodGroup}</td>
                  <td>
                    <span className={`badge ${u.isBanned ? "badge-red" : "badge-green"}`}>
                      {u.isBanned ? "Banned" : "Active"}
                    </span>
                  </td>
                  <td>
                    <button
                      onClick={() => toggleBan(u.id)}
                      className={`btn text-xs ${u.isBanned ? "btn-primary" : "btn-danger"}`}
                    >
                      {u.isBanned ? "Unban" : "Ban"}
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