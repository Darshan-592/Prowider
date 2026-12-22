
"use client";

import { useEffect, useState } from "react";

type Provider = {
  id: number;
  name: string;
  monthlyQuota: number;
  assignedCount: number;
  totalLeads: number;
  services: string[];
};

type Lead = {
  id: number;
  customerName: string;
  mobile: string;
  city: string;
  description: string;
  service: string;
  createdAt: string;
  status: string;
};

type DashboardData = {
  providers: Provider[];
  leads: Lead[];
  total: number;
  month: string;
};

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [search, setSearch] = useState("");
  const [service, setService] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let pending = false;

    async function load() {
      if (pending) return;
      pending = true;

      try {
        const params = new URLSearchParams({
          search,
          service,
          page: String(page),
        });
        const response = await fetch(`/api/dashboard?${params}`, {
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Could not load dashboard.");
        const result = await response.json();
        if (active) {
          setData(result);
          setError("");
        }
      } catch {
        if (active) setError("Could not load dashboard. Retrying...");
      } finally {
        pending = false;
      }
    }

    load();
    const timer = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [search, service, page]);

  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 10));

  return (
    <main className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8">
      <h1 className="mb-2 text-3xl font-bold">Provider Dashboard</h1>
      <a className="text-blue-700 underline" href="/request-service">
        Request a service
      </a>
      {error && <p className="mt-4 text-red-700">{error}</p>}
      {!data && <p className="mt-4">Loading...</p>}

      {data && (
        <>
          <h2 className="mb-3 mt-6 text-xl font-semibold">
            Providers — {data.month}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.providers.map((p) => (
              <section key={p.id} className="rounded-xl bg-white p-4 shadow">
                <h3 className="font-bold">{p.name}</h3>
                <p>Services: {p.services.join(", ")}</p>
                <p>Monthly quota: {p.monthlyQuota}</p>
                <p>Assigned this month: {p.assignedCount}</p>
                <p>Remaining: {p.monthlyQuota - p.assignedCount}</p>
                <p>Total leads: {p.totalLeads}</p>
              </section>
            ))}
          </div>

          <h2 className="mb-3 mt-8 text-xl font-semibold">Leads</h2>
          <div className="mb-4 flex flex-wrap gap-3">
            <input
              className="rounded-lg border bg-white p-2"
              placeholder="Search name, mobile or city"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <select
              className="rounded-lg border bg-white p-2"
              value={service}
              onChange={(e) => {
                setService(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All services</option>
              <option value="1">Service 1</option>
              <option value="2">Service 2</option>
              <option value="3">Service 3</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-lg bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-200">
                <tr>
                  {["ID", "Name", "Mobile", "City", "Service",
                    "Description", "Date", "Status"].map((h) => (
                    <th key={h} className="p-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.leads.map((l) => (
                  <tr key={l.id} className="border-t">
                    <td className="p-3">{l.id}</td>
                    <td className="p-3">{l.customerName}</td>
                    <td className="p-3">{l.mobile}</td>
                    <td className="p-3">{l.city}</td>
                    <td className="p-3">{l.service}</td>
                    <td className="p-3">{l.description}</td>
                    <td className="p-3">
                      {new Date(l.createdAt).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                      })}
                    </td>
                    <td className="p-3">{l.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.leads.length === 0 && <p className="p-3">No leads found.</p>}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              className="rounded bg-white px-3 py-2 disabled:opacity-40"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>Page {page} of {pages}</span>
            <button
              className="rounded bg-white px-3 py-2 disabled:opacity-40"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </main>
  );
}
