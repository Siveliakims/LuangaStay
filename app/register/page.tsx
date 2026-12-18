import type { Metadata } from "next";
import Link from "next/link";
import { signUpAction } from "@/app/actions";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; message?: string }>;
}) {
  const { error, message } = await searchParams;
  return (
    <section className="section container narrow">
      <form className="form-card" action={signUpAction}>
        <span className="eyebrow">JOIN LUANGWASTAY</span><h1>Create your account</h1>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-success" role="status">{message}</p>}
        <label>Full name<input name="full_name" autoComplete="name" required /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete="new-password" minLength={10} required /><span className="form-note">Use at least 10 characters.</span></label>
        <label>I am joining as
          <select name="role" defaultValue="tourist">
            <option value="tourist">Tourist</option>
            <option value="property_owner">Property owner</option>
            <option value="safari_guide">Safari guide</option>
          </select>
        </label>
        <button className="btn btn-primary full" type="submit">Create account</button>
        <p className="form-note">Administrator access is assigned by an existing administrator; it cannot be selected here.</p>
        <p className="form-note">Already have an account? <Link href="/login">Sign in</Link></p>
      </form>
    </section>
  );
}
