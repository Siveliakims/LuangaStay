"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/app/lib/supabase/server";

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/dashboard";
}

export async function signInAction(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));
  if (!email || !password) redirect("/login?error=Enter+your+email+and+password");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?error=Authentication+is+not+configured");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  redirect(next);
}

export async function signUpAction(formData: FormData) {
  const fullName = String(formData.get("full_name") ?? "").trim().slice(0, 120);
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const requestedRole = String(formData.get("role") ?? "tourist");
  const role = ["tourist", "property_owner", "safari_guide"].includes(requestedRole) ? requestedRole : "tourist";
  if (!fullName || !email || password.length < 10) {
    redirect("/register?error=Enter+your+name,+a+valid+email,+and+a+password+of+at+least+10+characters");
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/register?error=Authentication+is+not+configured");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, account_type: role },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/auth/callback?next=/dashboard`,
    },
  });
  if (error) redirect(`/register?error=${encodeURIComponent(error.message)}`);
  if (!data.session) redirect("/register?message=Check+your+email+to+confirm+your+account");
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/");
}

export async function updateProfileAction(formData: FormData) {
  const fullName = String(formData.get("full_name") ?? "").trim().slice(0, 120);
  if (fullName.length < 2) redirect("/dashboard?error=Name+must+contain+at+least+2+characters");
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/dashboard?error=Profile+services+are+not+configured");
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id);
  if (error) redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  redirect("/dashboard?profile=updated");
}
