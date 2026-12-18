import Link from "next/link";
import { getCurrentProfile } from "@/app/lib/auth";
import { signOut } from "@/app/actions";

export async function SiteHeader() {
  const current = await getCurrentProfile();
  return (
    <header className="site-header">
      <div className="container nav-row">
        <Link className="brand" href="/">Luangwa<span>Stay</span></Link>
        <button className="mobile-toggle" id="mobile-toggle" aria-label="Open menu" type="button">☰</button>
        <nav className="nav-links" id="nav-links" aria-label="Main navigation">
          <Link href="/stays">Stays</Link>
          <Link href="/guides">Safari guides</Link>
          <Link href="/experiences">Experiences</Link>
          <Link href="/assistant">Trip assistant</Link>
          <Link href="/list-your-service">Become a host</Link>
        </nav>
        <div className="nav-actions">
          {current ? (
            <>
              <Link className="text-link" href="/dashboard">{current.profile.full_name || "My account"}</Link>
              <form action={signOut}><button className="btn btn-outline" type="submit">Sign out</button></form>
            </>
          ) : (
            <>
              <Link className="text-link" href="/login">Sign in</Link>
              <Link className="btn btn-outline" href="/register">Join us</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
