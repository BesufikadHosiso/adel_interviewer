import { Suspense } from "react";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/AdminLoginForm";
import { isAdmin } from "@/lib/admin";

async function RedirectIfAdmin() {
  if (await isAdmin()) {
    redirect("/admin");
  }
  return null;
}

export default function AdminLoginPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-12">
      <Suspense fallback={null}>
        <RedirectIfAdmin />
      </Suspense>

      <div className="w-full max-w-sm space-y-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Private
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Admin login
          </h1>
          <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Enter the admin password to view interview results.
          </p>
        </header>

        <AdminLoginForm />
      </div>
    </main>
  );
}
