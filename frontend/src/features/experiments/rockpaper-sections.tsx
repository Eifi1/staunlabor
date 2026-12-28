/**
 * The text below the play of rock, paper, scissors: `RockpaperModel`, `RockpaperComputed`, `RockpaperTrick`.
 *
 * Apart from `rockpaper-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rockpaper-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { RockpaperRequest } from "@/shared/types/experiments";
import { exhibitEntry } from "./exhibits";
import { HabitChart } from "./rockpaper-views";
import { useExperimentsDefaults } from "./use-experiments";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.rockpaper.${part}.${key}`);
}

/** The neighbours, each with the sentence that leads to it. */
const LINKS = ["dice", "dilemma", "pagerank"] as const;

export function RockpaperModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = (a_{i+1} - a_i) \bmod 3`}
        reads={m("step")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "a_i", meaning: s("a") },
          { tex: "i", meaning: s("i") },
        ]}
      />
      <p>{m("chain")}</p>
      <Equation
        tex={String.raw`G_k = N_{k-1} - N_{k+1}`}
        reads={m("reply")}
        symbols={[
          { tex: "G_k", meaning: s("G") },
          { tex: "N_{k-1}", meaning: s("won") },
          { tex: "N_{k+1}", meaning: s("lost") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <Equation
        tex={String.raw`2\sigma = 2 \sqrt{\tfrac{2}{3}\, n}`}
        reads={m("luck")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("nature")}</p>
      {LINKS.map((exhibit) => (
        <p key={exhibit}>
          {m(`${exhibit}_link`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function RockpaperComputed() {
  const c = useWords("computed");
  return (
    <>
      <p>{c("lots")}</p>
      <p>{c("stand_in")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RockpaperTrick() {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rockpaper as RockpaperRequest | undefined;
  const w = useWords("sweet");
  const s = useWords("symbols");
  const h = useWords("habit");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("people")}</p>
      <Equation
        tex={String.raw`\overline{D} = n\,h`}
        reads={w("known")}
        symbols={[
          { tex: String.raw`\overline{D}`, meaning: s("D") },
          { tex: "n", meaning: s("n") },
          { tex: "h", meaning: s("h") },
        ]}
      />
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HabitChart seed={start.seed} />
          <figcaption className="text-center text-caption text-muted">{h("caption")}</figcaption>
        </figure>
      )}
      <p>{w("learnt")}</p>
      <p>{w("safe")}</p>
    </>
  );
}
