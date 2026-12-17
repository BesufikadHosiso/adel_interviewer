import DiscoveryNotice from "@/components/DiscoveryNotice";
import StartForm from "@/components/StartForm";

export default function Home() {
  return (
    <>
      <DiscoveryNotice />
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md space-y-8">
          <header className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight">
              School Discovery Interview
            </h1>
            <p className="text-base leading-7 text-zinc-600 dark:text-zinc-400">
              A short conversation about the problems that make your work
              harder, so we can decide what to build next.
            </p>
          </header>

          <section
            aria-labelledby="consent-heading"
            className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-900/50"
          >
            <h2 id="consent-heading" className="text-sm font-semibold">
              Before you start
            </h2>
            <ul className="space-y-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              <li>It takes about 10 minutes, in simple English.</li>
              <li>Your answers are saved and read by one developer.</li>
              <li>Please do not include student or staff names.</li>
              <li>No account or email is needed.</li>
            </ul>
          </section>

          <StartForm />
        </div>
      </main>
    </>
  );
}
