/**
 * The text below the play of the page `ropewave`: `RopewaveModel`, `RopewaveComputed`, `RopewaveTrick`. The page holds the
 * state and the play, `ropewave-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MirrorView } from "./ropewave-views";
import type { Setup } from "./simulate/ropewave";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ropewave.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["string", "to_string"],
    ["cableecho", "to_cableecho"],
    ["echo", "to_echo"],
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

export function RopewaveModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const speeds = [
    { tex: "v_1", meaning: s("v1"), unit: "m/s" },
    { tex: "v_2", meaning: s("v2"), unit: "m/s" },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`v = \sqrt{\frac{T}{\mu}}`}
        reads={m("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "kg/m" },
        ]}
      />
      <p>{m("speed_numbers")}</p>
      <p>{m("knot")}</p>
      <Equation
        tex={String.raw`r = \frac{v_2 - v_1}{v_2 + v_1}`}
        reads={m("share")}
        symbols={[{ tex: "r", meaning: s("r") }, ...speeds]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`r^2 + \frac{v_1}{v_2}\,(1 + r)^2 = 1`}
        reads={m("energy")}
        symbols={[{ tex: "r", meaning: s("r") }, { tex: "1 + r", meaning: s("on") }, ...speeds]}
      />
      <p>{m("energy_numbers")}</p>
      <Neighbours />
    </>
  );
}

export function RopewaveComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} y(x, t) &= f\!\left(t - \tfrac{x}{v}\right) \\ &\quad + r\,f\!\left(t - \tfrac{2L - x}{v}\right) \end{aligned}`}
        reads={c("waves")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function RopewaveTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("why")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MirrorView setup={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("straight")}</p>
      <p>{w("ring")}</p>
    </>
  );
}
