import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link className="brand" href="/">Luangwa<span>Stay</span></Link>
            <p>Find your place in the wild. Stay local, travel thoughtfully, and meet the people who make Zambia unforgettable.</p>
          </div>
          <div>
            <h4>DISCOVER</h4>
            <p><Link href="/stays">Places to stay</Link></p>
            <p><Link href="/guides">Safari guides</Link></p>
            <p><Link href="/experiences">Local experiences</Link></p>
          </div>
          <div>
            <h4>LUANGWASTAY</h4>
            <p><Link href="/assistant">Travel assistant</Link></p>
            <p><Link href="/list-your-service">List your service</Link></p>
            <p><Link href="/dashboard">Your dashboard</Link></p>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} LuangwaStay. All rights reserved.</div>
      </div>
    </footer>
  );
}
