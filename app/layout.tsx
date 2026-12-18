import type { Metadata } from "next";
import "../css/style.css";
import "./globals.css";
import { SiteFooter } from "@/app/components/site-footer";
import { SiteHeader } from "@/app/components/site-header";
import { MobileNav } from "@/app/components/mobile-nav";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "LuangwaStay | Stays, Safari Guides & Local Experiences",
    template: "%s | LuangwaStay",
  },
  description: "Book welcoming stays, trusted safari guides and unforgettable local experiences around South Luangwa and Zambia.",
  openGraph: {
    title: "LuangwaStay",
    description: "Find your place in the wild.",
    type: "website",
  },
  icons: { icon: "/assets/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <MobileNav />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
