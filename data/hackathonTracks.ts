import type { HackathonTrack } from "@/types";

export const hackathonTracks: HackathonTrack[] = [
  {
    number: "01",
    art: "health",
    name: "Biology and Physical Health",
    description:
      "Healthcare is expensive, confusing, and out of reach for billions. Medical knowledge that could help people is locked behind jargon and paywalls.",
    examples: [
      "Diagnostic aids for underserved clinics",
      "Patient education tools",
      "Health literacy for treatment decisions",
    ],
  },
  {
    number: "02",
    art: "mind",
    name: "Neuroscience and Mental Health",
    description:
      "There are not enough therapists. Stigma prevents people from seeking help. Quality care is gatekept by insurance and geography.",
    examples: [
      "Evidence-based therapeutic support tools",
      "Mental health literacy platforms",
      "Early recognition and triage tools",
    ],
  },
  {
    number: "03",
    art: "learning",
    name: "Economic Empowerment and Education",
    description:
      "Talent is universal. Access to quality education and opportunity is not. Language, geography, and wealth lock people out.",
    examples: [
      "Adaptive tutoring",
      "Career transition guidance",
      "Financial literacy for underserved communities",
    ],
  },
  {
    number: "04",
    art: "creative",
    name: "Creative Flourishing",
    description:
      "As AI handles routine work, questions about human purpose become urgent. Access to creative development and cultural preservation is unequal.",
    examples: [
      "Community storytelling platforms",
      "Language and culture preservation tools",
      "Purpose and meaning exploration guides",
    ],
  },
];
