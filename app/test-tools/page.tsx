
"use client";

import { useState } from "react";

type TestData = {
  month: string;
  providers: {
    id: number;
    name: string;
    active: boolean;
    monthlyQuota: number;
    assignedCount: number;
    remainingQuota: number;
    services: string[];
  }[];
  pendingLeads: {
    id: number;
    customerName: string;
    mobile: string;
    status: string;
    pendingReason: string | null;
    service: { name: string };
  }[];
  notificationCounts: {
    pending: number;
    failed: number;
    sent: number;
  };
};

export default function TestToolsPage() {
  const [password, setPassword] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TestData | null>(null);
  const [result, setResult] = useState<unknown>(null);
  const [message, setMessage] = useState("");

  async function loadData(secret = password) {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/test-tools", {
        headers: {
          "x-test-tools-password": secret,
        },
        cache: "no-store",
      });

      const json = await response.json();

      if (!response.ok) {
        throw new Error(json.message || "Access denied.");
      }

      setData(json);
      setAuthorized(true);
      setMessage("Test tools loaded successfully.");
    } catch (error) {
      setAuthorized(false);
      setData(null);
      setMessage(
        error instanceof Error ? error.message : "Unable to connect."
      );
    } finally {
      setLoading(false);
    }
  }

  async function runAction(action: string, extra: object = {}) {
    setLoading(true);
    setResult(null);
    setMessage("");

    try {
      const response = await fetch("/api/test-tools", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-test-tools-password": password,
        },
        body: JSON.stringify({ action, ...extra }),
      });

      const json = await response.json();

      if (!response.ok) {
        throw new Error(json.message || "Test action failed.");
      }

      setResult(json);
      setMessage(json.message || "Operation completed.");
      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Operation failed."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!authorized) {
    return (
      <main className="mx-auto max-w-md p-8">
        <h1 className="mb-3 text-3xl font-bold">Protected Test Tools</h1>
        <p className="mb-6 text-gray-600">
          Enter the test-tools password to continue.
        </p>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            loadData();
          }}
          className="space-y-4"
        >
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter test-tools password"
            required
            className="w-full rounded border p-3"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-blue-600 p-3 text-white disabled:opacity-50"
          >
            {loading ? "Checking..." : "Access Test Tools"}
          </button>
        </form>

        {message && (
          <p className="mt-4 text-sm text-red-600">{message}</p>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Test Tools Dashboard</h1>
          <p className="text-gray-600">
            Provider allocation, quotas, payment and notification testing.
          </p>
        </div>

        <button
          onClick={() => loadData()}
          disabled={loading}
          className="rounded bg-gray-800 px-4 py-2 text-white"
        >
          Refresh Data
        </button>
      </div>

      {message && (
        <p className="rounded border p-3 text-sm">{message}</p>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Generate Test Leads</h2>

        <div className="flex flex-wrap gap-3">
          {[1, 10, 20].map((count) => (
            <button
              key={count}
              onClick={() => runAction("generate", { count })}
              disabled={loading}
              className="rounded bg-blue-600 px-5 py-3 text-white disabled:opacity-50"
            >
              Generate {count} Leads
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Payment Webhook Simulations</h2>
        <p className="text-sm text-gray-600">
          These buttons send requests through the actual payment webhook
          endpoint. Each test creates a separate test subscription.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() =>
              runAction("simulate-webhook", { scenario: "success" })
            }
            disabled={loading}
            className="rounded bg-green-700 px-4 py-3 text-white disabled:opacity-50"
          >
            Simulate Successful Webhook
          </button>

          <button
            onClick={() =>
              runAction("simulate-webhook", { scenario: "failed" })
            }
            disabled={loading}
            className="rounded bg-red-700 px-4 py-3 text-white disabled:opacity-50"
          >
            Simulate Failed Webhook
          </button>

          <button
            onClick={() =>
              runAction("simulate-webhook", { scenario: "duplicate" })
            }
            disabled={loading}
            className="rounded bg-purple-700 px-4 py-3 text-white disabled:opacity-50"
          >
            Simulate Duplicate Webhook
          </button>

          <button
            onClick={() =>
              runAction("simulate-webhook", { scenario: "invalid" })
            }
            disabled={loading}
            className="rounded bg-orange-600 px-4 py-3 text-white disabled:opacity-50"
          >
            Simulate Invalid Signature
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Allocation and Notifications</h2>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => runAction("retry-allocations")}
            disabled={loading}
            className="rounded bg-green-700 px-4 py-3 text-white disabled:opacity-50"
          >
            Retry Pending Allocations
          </button>

          <button
            onClick={() => runAction("simulate-notification-failure")}
            disabled={loading}
            className="rounded bg-orange-600 px-4 py-3 text-white disabled:opacity-50"
          >
            Simulate Notification Failure
          </button>

          <button
            onClick={() => runAction("retry-notifications")}
            disabled={loading}
            className="rounded bg-purple-700 px-4 py-3 text-white disabled:opacity-50"
          >
            Retry Failed Notifications
          </button>
        </div>
      </section>

      {data && (
        <>
          <section className="space-y-4">
            <h2 className="text-xl font-bold">
              Provider Quotas - {data.month}
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border p-3">Provider</th>
                    <th className="border p-3">Services</th>
                    <th className="border p-3">Status</th>
                    <th className="border p-3">Quota</th>
                    <th className="border p-3">Assigned</th>
                    <th className="border p-3">Remaining</th>
                  </tr>
                </thead>

                <tbody>
                  {data.providers.map((provider) => (
                    <tr key={provider.id}>
                      <td className="border p-3">{provider.name}</td>
                      <td className="border p-3">
                        {provider.services.join(", ")}
                      </td>
                      <td className="border p-3">
                        {provider.active ? "Active" : "Inactive"}
                      </td>
                      <td className="border p-3">
                        {provider.monthlyQuota}
                      </td>
                      <td className="border p-3">
                        {provider.assignedCount}
                      </td>
                      <td className="border p-3">
                        {provider.remainingQuota}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold">Notification Status</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded border p-4">
                <p className="text-gray-600">Pending</p>
                <p className="text-2xl font-bold">
                  {data.notificationCounts.pending}
                </p>
              </div>

              <div className="rounded border p-4">
                <p className="text-gray-600">Failed</p>
                <p className="text-2xl font-bold">
                  {data.notificationCounts.failed}
                </p>
              </div>

              <div className="rounded border p-4">
                <p className="text-gray-600">Sent (simulated)</p>
                <p className="text-2xl font-bold">
                  {data.notificationCounts.sent}
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold">
              Pending Allocations ({data.pendingLeads.length})
            </h2>

            {data.pendingLeads.length === 0 ? (
              <p className="rounded border p-4 text-gray-600">
                No pending allocations.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border p-3">Lead ID</th>
                      <th className="border p-3">Customer</th>
                      <th className="border p-3">Mobile</th>
                      <th className="border p-3">Service</th>
                      <th className="border p-3">Reason</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.pendingLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td className="border p-3">{lead.id}</td>
                        <td className="border p-3">{lead.customerName}</td>
                        <td className="border p-3">{lead.mobile}</td>
                        <td className="border p-3">{lead.service.name}</td>
                        <td className="border p-3">
                          {lead.pendingReason || "Not specified"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {result !== null && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Latest Test Result</h2>
          <pre className="overflow-x-auto rounded bg-gray-100 p-4 text-sm">
            {JSON.stringify(result, null, 2)}
          </pre>
        </section>
      )}

      <p className="text-sm text-gray-500">
        Notification delivery is simulated. No real email or SMS is sent.
      </p>
    </main>
  );
}
