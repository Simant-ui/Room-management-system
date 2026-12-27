"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";

interface ExpenseItem {
  _id: string;
  expenseNumber: string;
  category: string;
  amount: number;
  vendor?: string;
  paymentMethod: string;
  description: string;
  expenseDate: string;
  propertyId?: { name: string };
}

interface Property {
  _id: string;
  name: string;
}

export default function ExpensesPage() {
  const [items, setItems] = useState<ExpenseItem[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    propertyId: "",
    category: "MAINTENANCE",
    amount: 0,
    vendor: "",
    paymentMethod: "CASH",
    description: "",
  });

  async function load() {
    const [eRes, pRes] = await Promise.all([
      fetch("/api/expenses?limit=50"),
      fetch("/api/properties?limit=50"),
    ]);
    if (eRes.ok) setItems((await eRes.json()).items || []);
    if (pRes.ok) setProperties((await pRes.json()).items || []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/expenses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Failed to record expense");
      return;
    }
    setMsg("Expense recorded and posted to double-entry ledger.");
    setShowForm(false);
    setForm({ propertyId: "", category: "MAINTENANCE", amount: 0, vendor: "", paymentMethod: "CASH", description: "" });
    await load();
  }

  return (
    <DashboardShell title="Expenses" subtitle="Track property expenses with automatic double-entry accounting journal entries.">
      <div className="flex justify-end">
        <button onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">
          <Plus className="w-4 h-4" /> Add Expense
        </button>
      </div>

      {msg && <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{err}</div>}

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border bg-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4 shadow-sm">
          <select value={form.propertyId} onChange={(e) => setForm({ ...form, propertyId: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="">General Organization Expense</option>
            {properties.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="ELECTRICITY">Electricity</option>
            <option value="WATER">Water</option>
            <option value="INTERNET">Internet</option>
            <option value="REPAIRS">Repairs</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="CLEANING">Cleaning</option>
            <option value="STAFF_SALARY">Staff Salary</option>
            <option value="SECURITY">Security</option>
            <option value="PROPERTY_TAX">Property Tax</option>
            <option value="OTHER">Other</option>
          </select>
          <input type="number" step="0.01" required placeholder="Amount (NPR)" value={form.amount || ""} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background">
            <option value="CASH">Cash</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="FONEPAY">Fonepay</option>
            <option value="ESEWA">eSewa</option>
            <option value="KHALTI">Khalti</option>
          </select>
          <input placeholder="Vendor (optional)" value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <input required placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="rounded-lg border px-3 py-2 text-sm bg-background" />
          <div className="md:col-span-2">
            <button type="submit" className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold">Record Expense</button>
          </div>
        </form>
      )}

      <div className="rounded-xl border bg-card overflow-x-auto shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="p-3">Ref #</th>
              <th className="p-3">Category</th>
              <th className="p-3">Description</th>
              <th className="p-3">Property</th>
              <th className="p-3">Method</th>
              <th className="p-3">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No expenses recorded yet.</td></tr>
            ) : (
              items.map((e) => (
                <tr key={e._id} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{e.expenseNumber}</td>
                  <td className="p-3 text-xs font-medium">{e.category}</td>
                  <td className="p-3">{e.description}</td>
                  <td className="p-3">{e.propertyId?.name || "General"}</td>
                  <td className="p-3 text-xs">{e.paymentMethod}</td>
                  <td className="p-3 tabular-nums font-semibold text-[#DC2626]">NPR {e.amount.toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
