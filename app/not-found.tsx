import type { Metadata } from "next";
import Link from "next/link";
import { PixelClawd } from "@/components/PixelClawd";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <section className="paper band">
      <div className="container page-head">
        <PixelClawd className="clawd" />
        <h1 className="display">Nothing taped here.</h1>
        <p className="lead">
          That page does not exist, or it moved. The things we actually built are
          one click away.
        </p>
        <div className="actions">
          <Button as={Link} href="/">
            Back to the home page
          </Button>
          <Button as={Link} variant="muted" href="/projects">
            See the projects
          </Button>
        </div>
      </div>
    </section>
  );
}
