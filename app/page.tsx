
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="flex items-center justify-between px-8 py-6">
        <h1 className="text-2xl font-bold text-blue-400">
          Prowider
        </h1>
        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-600 px-5 py-2 hover:bg-slate-800"
        >
          Dashboard
        </Link>
      </nav>

      <section className="flex min-h-[75vh] flex-col items-center justify-center px-6 text-center">
        <p className="mb-4 rounded-full bg-blue-500/10 px-4 py-2 text-sm text-blue-300">
          Lead Generation & Automatic Distribution
        </p>

        <h2 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
          Connect Customers with the Right Service Providers
        </h2>

        <p className="mt-6 max-w-xl text-lg text-slate-400">
          Submit your service requirements and let Prowider
          distribute your request to the right providers
          automatically.
        </p>

        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/request-service"
            className="rounded-lg bg-blue-600 px-8 py-4 font-semibold hover:bg-blue-700"
          >
            Request a Service
          </Link>

          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-600 px-8 py-4 font-semibold hover:bg-slate-800"
          >
            Provider Dashboard
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">
        © 2026 Prowider. Lead Management Platform.
      </footer>
    </main>
  );
}
