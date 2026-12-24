/**
 * The topics as places of their own (Marcel, 2026-12-05: an entry "in dem
 * die Themenbereiche aufgeführt sind, inklusive Beschreibung und ansprechender
 * Bebilderung"; `docs/plan.md`, "The sidebar and the topics"): each topic's
 * icon, the exhibit whose drawing stands for it, and the three its text names.
 *
 * The picture is an exhibit's own live drawing, as on the exhibit cards, not
 * a picture made for the topic: it is drawn in the reader's language and
 * appearance, and costs no artwork to keep. The link previews
 * (`public/previews`) are not used: they carry the German title and text.
 *
 * What a topic holds is still `ExhibitEntry.topics`; this list only chooses
 * among them, and `topics.test.ts` holds it to them.
 */

import {
  Activity,
  ArrowRightLeft,
  Atom,
  Beaker,
  Cog,
  Cpu,
  Dice5,
  Earth,
  Eye,
  Leaf,
  type LucideIcon,
  Moon,
  Mountain,
  Rainbow,
  RotateCw,
  Scale,
  Shapes,
  Thermometer,
  Volume2,
  Wind,
  Zap,
} from "lucide-react";
import { EXHIBITS, EXHIBITS_PATH, type Exhibit, type ExhibitEntry, type Topic } from "./exhibits";

/** The topics' page, beside the page of every exhibit. */
export const TOPICS_PATH = "/topics";

export interface TopicEntry {
  icon: LucideIcon;
  /** The exhibit whose drawing is the topic's picture: one of `examples`. */
  picture: Exhibit;
  /** The three exhibits the topic's text names, in the text's order. */
  examples: readonly [Exhibit, Exhibit, Exhibit];
}

export const TOPIC_ENTRIES: Readonly<Record<Topic, TopicEntry>> = {
  momentum: { icon: ArrowRightLeft, picture: "cradle", examples: ["cradle", "rocket", "bounce"] },
  angular_momentum: { icon: RotateCw, picture: "gyroscope", examples: ["platform", "gyroscope", "foucault"] },
  energy: { icon: Mountain, picture: "race", examples: ["race", "cone", "peg"] },
  oscillation: { icon: Activity, picture: "metronomes", examples: ["harmonograph", "wave", "metronomes"] },
  equilibrium: { icon: Scale, picture: "arch", examples: ["overhang", "arch", "ship"] },
  geometry: { icon: Shapes, picture: "wheels", examples: ["rollers", "wheels", "oloid"] },
  flow: { icon: Wind, picture: "elephant", examples: ["smoke", "elephant", "bell"] },
  heat: { icon: Thermometer, picture: "leidenfrost", examples: ["convection", "leidenfrost", "stirling"] },
  sound: { icon: Volume2, picture: "rubens", examples: ["rubens", "doppler", "glass"] },
  electricity: { icon: Zap, picture: "kelvin", examples: ["kelvin", "ring", "cage"] },
  chance: { icon: Dice5, picture: "galton", examples: ["galton", "needle", "dice"] },
  light: { icon: Rainbow, picture: "rainbow", examples: ["rainbow", "sky", "polarizer"] },
  perception: { icon: Eye, picture: "moire", examples: ["chair", "moire", "pulfrich"] },
  life: { icon: Leaf, picture: "zebra", examples: ["predator", "ants", "zebra"] },
  earth: { icon: Earth, picture: "tides", examples: ["seasons", "tides", "quake"] },
  information: { icon: Cpu, picture: "conway", examples: ["sorting", "conway", "hamming"] },
  chemistry: { icon: Beaker, picture: "chromatography", examples: ["chromatography", "voltaic", "candle"] },
  atoms: { icon: Atom, picture: "orbitals", examples: ["goldfoil", "electrons", "orbitals"] },
  technique: { icon: Cog, picture: "escapement", examples: ["escapement", "capstan", "ram"] },
  space: { icon: Moon, picture: "orbit", examples: ["phases", "orbit", "slingshot"] },
};

/** The page of every exhibit, filtered by the topic (`exhibits-page.tsx`). */
export function topicHref(topic: Topic): string {
  return `${EXHIBITS_PATH}?topic=${topic}`;
}

/** The exhibits about the topic, in the lists' order. */
export function exhibitsAbout(topic: Topic): readonly ExhibitEntry[] {
  return EXHIBITS.filter((entry) => entry.topics.includes(topic));
}
