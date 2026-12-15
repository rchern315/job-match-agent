import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  if (!user) redirect("/login");

  return (
    <div>
      <nav className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-3 text-sm">
          <Link href="/dashboard" className="font-semibold text-brand">
            Job Match Agent
          </Link>
          <Link href="/dashboard" className="hover:underline">
            Matches
          </Link>
          <Link href="/profile" className="hover:underline">
            Profile
          </Link>
          <form action="/auth/signout" method="post" className="ml-auto">
            <button className="text-stone-500 hover:underline">Sign out</button>
          </form>
        </div>
      </nav>
      <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
    </div>
  );
}
