"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface Vendor {
  _id: string;
  name: string;
  serviceCategory: string;
  phone: string;
  email?: string;
  address?: string;
}

export default function VendorsPage() {
  const [items, setItems] = useState<Vendor[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    name: "",
    serviceCategory: "PLUMBING",
    phone: "",
    email: "",
    address: "",
  });

  async function load() {
    const res = await fetch("/api/vendors");
    if (res.ok) setItems((await res.json()).items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/vendors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) setErr(data.error || "Failed to add vendor");
    else {
      setMsg("Vendor saved.");
      setShowForm(false);
      setForm({ name: "", serviceCategory: "PLUMBING", phone: "", email: "", address: "" });
      await load();
    }
  }

  return (
    <DashboardShell title="Vendors & Suppliers" subtitle="Manage plumbers, electricians, cleaners, contractors, and service providers.">
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> Add Vendor
        </button>
      </div>
      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}
      {showForm && (
        <form onSubmit={submit} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-sm">
          <input required placeholder="Vendor Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select value={form.serviceCategory} onChange={(e) => setForm({ ...form, serviceCategory: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="PLUMBING">Plumbing</option>
            <option value="ELECTRICAL">Electrical</option>
            <option value="CARPENTRY">Carpentry</option>
            <option value="CLEANING">Cleaning</option>
            <option value="SECURITY">Security</option>
            <option value="INTERNET">Internet</option>
            <option value="CONTRACTOR">Contractor</option>
          </select>
          <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input placeholder="Address (optional)" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background md:col-span-2" />
          <div className="md:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Save Vendor</button>
          </div>
        </form>
      )}
      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Vendor</th>
              <th className="p-3">Service</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Address</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">No vendors added yet.</td></tr>
            ) : (
              items.map((v) => (
                <tr key={v._id} className="border-b last:border-0">
                  <td className="p-3"><p className="font-medium">{v.name}</p><p className="text-xs text-muted-foreground">{v.email || "-"}</p></td>
                  <td className="p-3 text-xs font-semibold">{v.serviceCategory}</td>
                  <td className="p-3 text-xs">{v.phone}</td>
                  <td className="p-3 text-xs">{v.address || "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
