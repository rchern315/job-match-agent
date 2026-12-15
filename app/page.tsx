import Link from "next/link";

const steps = [
  { title: "Tell it what you want", body: "\"Remote cloud security roles, $130k+, no travel.\" Plain words, no filters to fiddle with." },
  { title: "Get honest match scores", body: "Every job gets a score with the reasons: what you clearly meet, and what's missing. Only 70%+ fits make your list." },
  { title: "Tailored, never invented", body: "Your resume is reordered and reworded for each job, with every change traced to a line you actually wrote." },
  { title: "You approve everything", body: "Nothing goes out until you say so. Edit, approve, then apply on the company's own page." },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-lg font-semibold text-brand">Job Match Agent</span>
        <Link href="/login" className="rounded-md border border-stone-300 px-4 py-2 text-sm hover:bg-white">
          Sign in
        </Link>
      </header>

      <section className="mt-20 max-w-3xl">
        <h1 className="text-5xl font-semibold leading-tight tracking-tight">
          Apply to fewer jobs. Get more of the right ones.
        </h1>
        <p className="mt-6 text-lg text-stone-600">
          An AI agent that finds jobs you&apos;re genuinely qualified for, explains why, and tailors your resume and
          cover letter without making anything up. You stay in control of every application.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-block rounded-md bg-brand px-6 py-3 font-medium text-white hover:opacity-90"
        >
          Get started free
        </Link>
      </section>

      <section className="mt-24 grid gap-6 sm:grid-cols-2">
        {steps.map((s, i) => (
          <div key={s.title} className="rounded-xl border border-stone-200 bg-white p-6">
            <div className="text-sm font-medium text-brand">Step {i + 1}</div>
            <h2 className="mt-1 text-lg font-semibold">{s.title}</h2>
            <p className="mt-2 text-stone-600">{s.body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
