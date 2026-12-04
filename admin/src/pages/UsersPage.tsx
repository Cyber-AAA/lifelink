// Users page with ban/unban using mock data (no API call)
import { useState } from "react";
import DemoBanner from "../components/DemoBanner";
import { managedUsers } from "../mock/data";
import type { ManagedUser } from "../mock/types";

type Filter = "all" | "active" | "banned";

export default function UsersPage() {
  // Copy the mock data into local state so we can edit it
  const [users, setUsers] = useState<ManagedUser[]>(managedUsers.map((u) => ({ ...u })));
  const [filter, setFilter] = useState<Filter>("all");

  // Flip isBanned for only the clicked row
  const toggleBan = (id: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, isBanned: !u.isBanned } : u))
    );
  };

  // Restore the original mock data
  const resetAll = () => {
    setUsers(managedUsers.map((u) => ({ ...u })));
    setFilter("all");
  };

  // Only show rows that match the chosen filter
  const visibleUsers = users.filter((u) => {
    if (filter === "active") return !u.isBanned;
    if (filter === "banned") return u.isBanned;
    return true;
  });

  // Small coloured badge for Active / Banned
  const StatusBadge = ({ banned }: { banned: boolean }) => (
    <span
      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
        banned ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
      }`}
    >
      {banned ? "Banned" : "Active"}
    </span>
  );

  return (
    <div className="space-y-4">
      <DemoBanner />
      <h2 className="text-2xl font-semibold text-gray-900">Users</h2>

      <div className="flex justify-end gap-2 mb-4">
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
        </select>
        <button
          onClick={resetAll}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Reset
        </button>
      </div>

      {visibleUsers.length === 0 && (
        <div className="rounded-lg bg-gray-50 text-gray-500 px-4 py-8 text-center text-sm">
          No users match this filter.
        </div>
      )}

      {visibleUsers.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left px-3 py-2 font-medium text-gray-700">Name</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Email</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Role</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Blood Group</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Status</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((u) => (
                <tr key={u.id} className="border-b border-gray-100">
                  <td className="px-3 py-2 text-gray-900">{u.name}</td>
                  <td className="px-3 py-2 text-gray-700">{u.email}</td>
                  <td className="px-3 py-2 text-gray-700">{u.role}</td>
                  <td className="px-3 py-2 text-gray-700">{u.bloodGroup}</td>
                  <td className="px-3 py-2">
                    <StatusBadge banned={u.isBanned} />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => toggleBan(u.id)}
                      className={`px-3 py-1 text-xs font-medium text-white rounded transition-colors ${
                        u.isBanned
                          ? "bg-green-600 hover:bg-green-700"
                          : "bg-red-600 hover:bg-red-700"
                      }`}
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