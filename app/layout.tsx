import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SkipLink } from "@/components/layout/SkipLink";
import { Reveal } from "@/components/motion/Reveal";
import { AgentationToolbar } from "@/components/dev/AgentationToolbar";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.claudebuildersmcgill.ca"),
  title: {
    default: "Claude Builder Club at McGill",
    template: "%s | Claude Builder Club",
  },
  description:
    "McGill's student builder community. We learn to build with AI, ship tools for students, and run the Claude Builders Hackathon.",
  openGraph: {
    type: "website",
    siteName: "Claude Builder Club",
    title: "Claude Builder Club at McGill",
    description:
      "McGill's student builder community. We learn to build with AI, ship tools for students, and run the Claude Builders Hackathon.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Claude Builder Club McGill" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Switzer (Fontshare) is the site typeface; Departure Mono is self-hosted in globals.css. */}
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=switzer@400,500,600,700&display=swap" />
        {/* Marks the document before paint so reveal styles never hide content from no-JS visitors. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.add('js')",
          }}
        />
      </head>
      <body>
        <SkipLink />
        <SiteHeader />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        <Reveal />
        {process.env.NODE_ENV === "development" && <AgentationToolbar />}
      </body>
    </html>
  );
}
