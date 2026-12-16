import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigProblem, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/config";

const PROTECTED = ["/dashboard", "/profile", "/matches"];

// Runs before each page: refreshes the Supabase session cookie and sends
// signed-out visitors on protected pages to /login.
export async function proxy(request: NextRequest) {
  // A missing or mistyped setting would otherwise crash every page with a bare
  // "Internal Server Error". Say what's wrong instead.
  const problem = supabaseConfigProblem();
  if (problem) {
    console.error(`Supabase setup problem: ${problem}`);
    return new NextResponse(
      `Setup problem: ${problem} Check the project's environment variables, then redeploy.`,
      { status: 500, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    supabaseUrl,
    supabasePublishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          // Keeps CDNs from caching a response that carries someone's session.
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // If Supabase can't be reached, treat the visitor as signed out rather than failing the page.
  let signedIn = false;
  try {
    const { data } = await supabase.auth.getUser();
    signedIn = !!data.user;
  } catch (e) {
    console.error("Couldn't check the session", e);
  }

  const path = request.nextUrl.pathname;
  if (!signedIn && PROTECTED.some((p) => path === p || path.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
