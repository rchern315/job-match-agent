import { NextResponse } from "next/server";
import { extractResume } from "@/lib/agent/resume";
import { requireUser } from "@/lib/supabase/server";

export const maxDuration = 120;

const MAX_BYTES = 5 * 1024 * 1024;

// Takes a resume as a PDF, a .docx, or pasted text, and saves both the text
// and the structured profile Claude pulls out of it.
export async function POST(request: Request) {
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    const pasted = String(form.get("text") ?? "").trim();

    let extracted;
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_BYTES) return NextResponse.json({ error: "Please use a file under 5 MB." }, { status: 400 });
      const bytes = Buffer.from(await file.arrayBuffer());
      const name = file.name.toLowerCase();

      if (name.endsWith(".pdf") || file.type === "application/pdf") {
        extracted = await extractResume({ pdfBase64: bytes.toString("base64") });
      } else if (name.endsWith(".docx")) {
        const mammoth = await import("mammoth");
        const { value } = await mammoth.extractRawText({ buffer: bytes });
        extracted = await extractResume({ text: value });
      } else {
        return NextResponse.json({ error: "Please upload a PDF or .docx file, or paste your resume." }, { status: 400 });
      }
    } else if (pasted.length > 200) {
      extracted = await extractResume({ text: pasted });
    } else {
      return NextResponse.json({ error: "Add a resume file or paste your resume text." }, { status: 400 });
    }

    const { profile, plain_text } = extracted;
    const { error } = await supabase
      .from("profiles")
      .update({
        resume_text: plain_text,
        resume_profile: profile,
        full_name: profile.full_name,
        headline: profile.headline,
      })
      .eq("id", user.id);
    if (error) throw error;

    return NextResponse.json({ profile });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Something went wrong." }, { status: 500 });
  }
}
