import type { Metadata } from "next";
import Link from "next/link";
import { signInAction } from "@/app/actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  return (
    <section className="section container narrow">
      <form className="form-card" action={signInAction}>
        <span className="eyebrow">WELCOME BACK</span><h1>Sign in</h1>
        {error && <p className="form-error" role="alert">{error}</p>}
        <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <input type="hidden" name="next" value={next ?? "/dashboard"} />
        <button className="btn btn-primary full" type="submit">Sign in</button>
        <p className="form-note">New to LuangwaStay? <Link href="/register">Create an account</Link></p>
      </form>
    </section>
  );
}
