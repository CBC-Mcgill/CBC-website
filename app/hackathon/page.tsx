import type { Metadata } from "next";
import { HackathonAbout } from "@/components/hackathon/HackathonAbout";
import { HackathonFaq } from "@/components/hackathon/HackathonFaq";
import { HackathonRecap } from "@/components/hackathon/HackathonRecap";
import { HackathonRuntime } from "@/components/hackathon/HackathonRuntime";
import { HackathonSponsors } from "@/components/hackathon/HackathonSponsors";
import { HackathonStage } from "@/components/hackathon/HackathonStage";
import { HackathonTeam } from "@/components/hackathon/HackathonTeam";
import { HackathonTracks } from "@/components/hackathon/HackathonTracks";
import "./hackathon.css";

export const metadata: Metadata = {
  title: "Hackathon",
  description:
    "Claude Builders AI Hackathon. One day to build with Claude at McGill University on April 4, 2027.",
};

// The hackathon page is the one place the site gets creative: a 3D desk scene you scroll into. The header and footer
// still come from the root layout. All of its CSS is scoped to .hk (app/hackathon/hackathon.css) and the scene
// scripts live in public/hackathon-3d.
export default function HackathonPage() {
  return (
    <div className="hk">
      <HackathonStage />
      <HackathonAbout />
      <div className="machine">
        {/* Last year slides up over Tracks: the pair share a wrapper so Tracks only stays pinned while Last year
            passes over it (hackathon.css, "Last year over Tracks") */}
        <div className="stack">
          <HackathonTracks />
          <HackathonRecap />
        </div>
        <HackathonSponsors />
        <HackathonFaq />
        <HackathonTeam />
      </div>
      <HackathonRuntime />
    </div>
  );
}
