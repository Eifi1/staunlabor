/**
 * The text below the chilli play: `ChilliModel`, `ChilliComputed`, `ChilliTrick`. The page holds the state and the play,
 * `chilli-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { LikeChart } from "./chilli-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The gate with two states, and what capsaicin does to it. */
function GateEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chilli.model.${key}`);
  const s = (key: string) => t(`experiments.chilli.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} P = \frac{1}{1 + e^{-x}} \\[4pt] x = 71.9 - \frac{\Delta E - zF\,(V + \Delta V)}{RT} \end{gathered}`}
        reads={m("gate")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J/mol" },
          { tex: "z", meaning: s("z") },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: String.raw`\Delta V`, meaning: s("dV"), unit: "V" },
          { tex: "R", meaning: s("R"), unit: "J/(mol K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta V = 200\ \text{mV} \cdot \frac{c}{c + 28.5\ \text{nmol/L}}`}
        reads={m("shift")}
        symbols={[
          { tex: String.raw`\Delta V`, meaning: s("dV"), unit: "mV" },
          { tex: "c", meaning: s("c"), unit: "nmol/L" },
        ]}
      />
    </>
  );
}

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["contact", "to_contact"],
    ["nerve", "to_nerve"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.chilli.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ChilliModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.chilli.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <GateEquations />
      <p>{m("measured")}</p>
      <p>{m("threshold")}</p>
      <p>{m("birds")}</p>
      <p>{m("scoville")}</p>
      <Neighbours />
    </>
  );
}

export function ChilliComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chilli.computed.${key}`);
  const s = (key: string) => t(`experiments.chilli.symbols.${key}`);
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} T^* = T \cdot \frac{E}{E - zF\,\Delta V} \\[4pt] E = \Delta E - zF\,V \end{gathered}`}
        reads={c("like")}
        symbols={[
          { tex: "T^*", meaning: s("like"), unit: "K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "E", meaning: s("E"), unit: "J/mol" },
          { tex: String.raw`\Delta E`, meaning: s("dE"), unit: "J/mol" },
          { tex: "z", meaning: s("z") },
          { tex: "F", meaning: s("F"), unit: "C/mol" },
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: String.raw`\Delta V`, meaning: s("dV"), unit: "V" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChilliTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.chilli.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LikeChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("cold")}</p>
      <p>{w("milk")}</p>
    </>
  );
}
