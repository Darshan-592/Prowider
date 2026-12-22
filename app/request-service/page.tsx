
"use client";

import { useState } from "react";

export default function RequestServicePage() {
  const [form, setForm] = useState({
    customerName: "",
    mobile: "",
    city: "",
    serviceId: "1",
    description: "",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setSuccess(false);

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          serviceId: Number(form.serviceId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      setSuccess(true);
      setMessage(
        data.allocation?.success
          ? "Request submitted and allocated successfully!"
          : "Request submitted. Provider allocation is pending."
      );

      setForm({
        customerName: "",
        mobile: "",
        city: "",
        serviceId: "1",
        description: "",
      });
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to submit request."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-12">
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-3xl font-bold text-slate-900">
          Request a Service
        </h1>

        <p className="mb-8 text-slate-600">
          Submit your details to connect with service providers.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block font-medium">Customer Name</label>
            <input
              name="customerName"
              value={form.customerName}
              onChange={handleChange}
              required
              className="w-full rounded-lg border p-3"
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium">Mobile Number</label>
            <input
              name="mobile"
              type="tel"
              value={form.mobile}
              onChange={handleChange}
              required
              pattern="[+]?[0-9 ()-]{10,20}"
              className="w-full rounded-lg border p-3"
              placeholder="Enter mobile number"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium">City</label>
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              required
              className="w-full rounded-lg border p-3"
              placeholder="Enter your city"
            />
          </div>

          <div>
            <label className="mb-2 block font-medium">Service Type</label>
            <select
              name="serviceId"
              value={form.serviceId}
              onChange={handleChange}
              className="w-full rounded-lg border p-3"
            >
              <option value="1">Service 1</option>
              <option value="2">Service 2</option>
              <option value="3">Service 3</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block font-medium">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              required
              rows={4}
              className="w-full rounded-lg border p-3"
              placeholder="Describe the service you need"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 p-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Request"}
          </button>
        </form>

        {message && (
          <p
            className={`mt-5 rounded-lg p-3 ${
              success
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-800"
            }`}
          >
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
