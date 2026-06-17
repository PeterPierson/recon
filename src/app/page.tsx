export default function Home() {
  const stats = [
    { label: "Climbing", value: "1,240 m" },
    { label: "Est. moving time", value: "2:48:30" },
    { label: "Fuel target", value: "78 g/hr" },
  ];

  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <p className="font-mono text-xs uppercase tracking-widest text-accent">
        Race Intelligence
      </p>
      <h1 className="mt-4 text-5xl font-semibold tracking-tight">
        Know the course before you line up.
      </h1>
      <p className="mt-4 max-w-xl text-muted">
        Recon turns a race URL into a calibrated pacing and fueling plan, course
        analysis, and a race-day gear call. No guessing. Every claim sourced.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-border bg-surface p-5"
          >
            <p className="font-mono text-xs uppercase tracking-wider text-muted">
              {stat.label}
            </p>
            <p className="mt-2 font-mono text-2xl">{stat.value}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
