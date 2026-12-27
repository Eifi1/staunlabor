/**
 * The text below the cable's play: `CableechoModel`, `CableechoComputed`, `CableechoTrick`. The page holds the state and
 * the play, `cableecho-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { EndsChart } from "./cableecho-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Line } from "./simulate/cableecho";

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["ultrasound", "to_ultrasound"],
    ["powerline", "to_powerline"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.cableecho.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** How much of the pulse a fault sends back. */
function ReflectionEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cableecho.model.${key}`);
  const s = (key: string) => t(`experiments.cableecho.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\varrho = \frac{Z - Z_0}{Z + Z_0}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`\varrho`, meaning: s("rho") },
          { tex: "Z", meaning: s("Z"), unit: "Ω" },
          { tex: "Z_0", meaning: s("Z0"), unit: "Ω" },
        ]}
      />
      <p>{m("signs")}</p>
      <Equation
        tex={String.raw`\begin{gathered} Z_\text{M} = R + Z_0 \\[4pt] Z_\text{L} = \frac{R\,Z_0}{R + Z_0} \end{gathered}`}
        reads={m("faults")}
        symbols={[
          { tex: String.raw`Z_\text{M}`, meaning: s("ZM"), unit: "Ω" },
          { tex: String.raw`Z_\text{L}`, meaning: s("ZL"), unit: "Ω" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
          { tex: "Z_0", meaning: s("Z0"), unit: "Ω" },
        ]}
      />
    </>
  );
}

export function CableechoModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.cableecho.model.${key}`);
  const s = (key: string) => t(`experiments.cableecho.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = \frac{k'\,c\,t}{2}`}
        reads={m("place")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "k'", meaning: s("kset") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("speed")}</p>
      <p>{m("resistance")}</p>
      <ReflectionEquations />
      <p>{m("loss")}</p>
      <p>{m("blind")}</p>
      <Neighbours />
    </>
  );
}

export function CableechoComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.cableecho.computed.${key}`);
  const s = (key: string) => t(`experiments.cableecho.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} u(x, t) &= f\!\left(t - \tfrac{x}{v}\right) \\ &\quad + \varrho\,f\!\left(t - \tfrac{2d - x}{v}\right) \end{aligned}`}
        reads={c("waves")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "V" },
          { tex: "f", meaning: s("f"), unit: "V" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("tnow"), unit: "s" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\varrho`, meaning: s("rho") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CableechoTrick({ line }: { line: Line | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.cableecho.sweet.${key}`);
  const s = (key: string) => t(`experiments.cableecho.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("wrong")}</p>
      {line && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <EndsChart line={line} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`d = L\,\frac{s_\text{A}}{s_\text{A} + s_\text{B}}`}
        reads={w("both")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`s_\text{A}`, meaning: s("sA"), unit: "m" },
          { tex: String.raw`s_\text{B}`, meaning: s("sB"), unit: "m" },
        ]}
      />
    </>
  );
}
