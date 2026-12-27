/**
 * The text below the play of the page `stadiumwave`: `StadiumwaveModel`, `StadiumwaveComputed`, `StadiumwaveTrick`. The page
 * holds the state and the play, `stadiumwave-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/stadiumwave";
import { FrontView } from "./stadiumwave-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.stadiumwave.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["nerve", "to_nerve"],
    ["defib", "to_defib"],
    ["reaction", "to_reaction"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function StadiumwaveModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const weight = { tex: "w_{ij}", meaning: s("w") };
  const threshold = { tex: "C", meaning: s("C") };
  const reaction = { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\sum_{j\ \text{up}} w_{ij} > C`}
        reads={m("rule")}
        symbols={[weight, threshold, { tex: "i, j", meaning: s("ij") }]}
      />
      <p>{m("weights_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} w_{ij} &\propto e^{-r/3}\left(1 - \delta + \delta\cos\varphi\right) \\ \delta &= \tfrac{s}{2}, \quad r \le 9 \end{aligned}`}
        reads={m("weights")}
        symbols={[
          weight,
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "s", meaning: s("s") },
          { tex: String.raw`\delta`, meaning: s("delta") },
        ]}
      />
      <p>{m("weights_numbers")}</p>
      <Equation
        tex={String.raw`v = \frac{k}{\tau}, \quad S(k) > C \ge S(k + 1)`}
        reads={m("front")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "1/s" },
          { tex: "k", meaning: s("k") },
          reaction,
          { tex: "S(k)", meaning: s("S") },
          threshold,
        ]}
      />
      <p>{m("front_numbers")}</p>
      <Equation
        tex={String.raw`\tau + T_{\text{up}} + T_{\text{rest}} < \frac{U}{v}`}
        reads={m("lap")}
        symbols={[
          reaction,
          { tex: String.raw`T_{\text{up}}`, meaning: s("Tup"), unit: "s" },
          { tex: String.raw`T_{\text{rest}}`, meaning: s("Trest"), unit: "s" },
          { tex: "U", meaning: s("U") },
          { tex: "v", meaning: s("v"), unit: "1/s" },
        ]}
      />
      <p>{m("lap_numbers")}</p>
      <p>{m("nature")}</p>
      <Neighbours />
    </>
  );
}

export function StadiumwaveComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`z' = \begin{cases} 1 & z = 0,\ \text{pull} > C \\ 0 & z = 0,\ \text{else} \\ 0 & z = Z \\ z + 1 & \text{else} \end{cases}`}
        reads={c("counter")}
        symbols={[
          { tex: "z", meaning: s("z") },
          { tex: "z'", meaning: s("z_next") },
          { tex: "Z", meaning: s("Z") },
          { tex: String.raw`\text{pull}`, meaning: s("pull") },
          { tex: "C", meaning: s("C") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("own")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StadiumwaveTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <FrontView start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("mass")}</p>
      <p>{w("direction")}</p>
    </>
  );
}
