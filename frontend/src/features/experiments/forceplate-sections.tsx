/**
 * The text below the jump's play: `ForceplateModel`, `ForceplateComputed`, `ForceplateTrick`. The page holds the state
 * and the play, `forceplate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MomentumChart } from "./forceplate-views";
import type { Setup } from "./simulate/forceplate";

/** What the scale shows, and what the area between its curve and the weight says. */
function ReadingEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.forceplate.model.${key}`);
  const s = (key: string) => t(`experiments.forceplate.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`F = m\,(g + a), \qquad M = \frac{F}{g}`}
        reads={m("reading")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <Equation
        tex={String.raw`\int (F - m g)\,\mathrm{d}t = m\,v`}
        reads={m("area")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("area_numbers")}</p>
    </>
  );
}

/** The push from the lowest point to tiptoe, the flight, and the clock that measures it. */
function JumpEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.forceplate.model.${key}`);
  const s = (key: string) => t(`experiments.forceplate.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{F}{m g} &= p\left(1 - \left(\tfrac{t}{T}\right)^5\right) \\ T &= \sqrt{\frac{D + H}{g\,\left(\frac{10}{21}\,p - \frac12\right)}} \\ v &= g\,T\left(\tfrac56\,p - 1\right) \end{aligned}`}
        reads={m("push")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
        ]}
      />
      <p>{m("push_numbers")}</p>
      <Equation
        tex={String.raw`h = \frac{v^2}{2 g}, \qquad h_{\text{U}} = \frac{g\,t_{\text{F}}^{\,2}}{8}`}
        reads={m("flight")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`h_{\text{U}}`, meaning: s("hU"), unit: "m" },
          { tex: String.raw`t_{\text{F}}`, meaning: s("tF"), unit: "s" },
        ]}
      />
      <p>{m("measured")}</p>
    </>
  );
}

/** Where to read on: a scale in free fall, the same push on the moon, and why a leg cannot push hard and fast at once. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["weightless", "to_weightless"],
    ["moon", "to_moon"],
    ["muscle", "to_muscle"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.forceplate.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ForceplateModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.forceplate.model.intro")}</p>
      <ReadingEquations />
      <JumpEquations />
      <Neighbours />
    </>
  );
}

export function ForceplateComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.forceplate.computed.${key}`);
  const s = (key: string) => t(`experiments.forceplate.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{F}{m g} &= 1 - (1 - l)\,\frac{1 - \cos \pi s}{2} \\ \frac{F}{m g} &= l + (p - l)\,\frac{1 - \cos \pi s}{2} \end{aligned}`}
        reads={c("dip")}
        symbols={[
          { tex: "l", meaning: s("l") },
          { tex: "p", meaning: s("p") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <Equation
        tex={String.raw`\frac{F}{m g} = s + q\,\sin \pi s`}
        reads={c("landing")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function ForceplateTrick({ start }: { start: Setup | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.forceplate.sweet.${key}`);
  const s = (key: string) => t(`experiments.forceplate.symbols.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MomentumChart start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\frac{1}{T_{\text{g}}}\int_0^{T_{\text{g}}} F\,\mathrm{d}t = m\,g`}
        reads={w("mean")}
        symbols={[
          { tex: String.raw`T_{\text{g}}`, meaning: s("Tg"), unit: "s" },
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{w("dip")}</p>
    </>
  );
}
