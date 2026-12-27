"use client";

import { useEffect, useState } from "react";
import { SuperAdminShell } from "@/components/SuperAdminShell";

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  isActive: boolean;
  organizationId?: { name: string; plan: string; subscriptionStatus: string };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/admin/users");
    if (res.ok) setUsers((await res.json()).items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function toggle(userId: string, isActive: boolean) {
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isActive }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "Action failed");
    else {
      setMsg(isActive ? "User activated." : "User suspended.");
      await load();
    }
  }

  const filtered = users.filter((u) => {
    const matchRole = roleFilter === "ALL" || u.role === roleFilter;
    const q = search.toLowerCase();
    const matchSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.organizationId?.name || "").toLowerCase().includes(q);
    return matchRole && matchSearch;
  });

  return (
    <SuperAdminShell
      title="Users & Owners Management"
      subtitle="Unified identity directory across Super Admins, Property Owners, Managers, Staff, and Tenants."
    >
      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, email, or organization..."
          className="rounded-lg border bg-card px-3 py-2 text-sm flex-1 min-w-[220px]"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border bg-card px-3 py-2 text-sm"
        >
          <option value="ALL">All Roles</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="OWNER">Owner</option>
          <option value="MANAGER">Manager</option>
          <option value="TENANT">Tenant</option>
        </select>
      </div>

      {msg && <div className="rounded-lg border bg-accent text-accent-foreground px-4 py-2.5 text-sm">{msg}</div>}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">User</th>
              <th className="p-3">Role</th>
              <th className="p-3">Organization / Plan</th>
              <th className="p-3">Status</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u._id} className="border-b last:border-0">
                <td className="p-3">
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </td>
                <td className="p-3 text-xs font-semibold">{u.role}</td>
                <td className="p-3 text-xs">
                  {u.organizationId ? `${u.organizationId.name} (${u.organizationId.plan})` : "Platform"}
                </td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${u.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-700"}`}>
                    {u.isActive ? "Active" : "Suspended"}
                  </span>
                </td>
                <td className="p-3">
                  <button
                    onClick={() => void toggle(u._id, !u.isActive)}
                    className="px-2.5 py-1 rounded border text-xs hover:bg-muted"
                  >
                    {u.isActive ? "Suspend" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SuperAdminShell>
  );
}
