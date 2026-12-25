/**
 * The text below the water pipe's play: `WaterhammerModel`, `WaterhammerComputed`, `WaterhammerTrick`. The page holds the
 * state and the play, `waterhammer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Pipe } from "./simulate/waterhammer";
import { ClosingChart } from "./waterhammer-views";

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["ram", "to_ram"],
    ["cableecho", "to_cableecho"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.waterhammer.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function WaterhammerModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.waterhammer.model.${key}`);
  const s = (key: string) => t(`experiments.waterhammer.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\Delta p = \varrho\,c\,v`}
        reads={m("surge")}
        symbols={[
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`c = \sqrt{\frac{K/\varrho}{1 + \dfrac{K\,D}{E\,e}}}`}
        reads={m("wave")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "K", meaning: s("K"), unit: "Pa" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "E", meaning: s("E"), unit: "Pa" },
          { tex: "e", meaning: s("e"), unit: "m" },
        ]}
      />
      <p>{m("walls")}</p>
      <Equation
        tex={String.raw`T = \frac{2\,L}{c}`}
        reads={m("round")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("gap")}</p>
      <p>{m("noise")}</p>
      <Neighbours />
    </>
  );
}

export function WaterhammerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.waterhammer.computed.${key}`);
  const s = (key: string) => t(`experiments.waterhammer.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p &= \tfrac{1}{2}\,(p_\text{A} + p_\text{B}) \\ &\quad + \tfrac{1}{2}\,\varrho\,c\,(u_\text{A} - u_\text{B}) \end{aligned}`}
        reads={c("step")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`p_\text{A},\ p_\text{B}`, meaning: s("pAB"), unit: "Pa" },
          { tex: String.raw`u_\text{A},\ u_\text{B}`, meaning: s("uAB"), unit: "m/s" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("values")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WaterhammerTrick({ pipe }: { pipe: Pipe | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.waterhammer.sweet.${key}`);
  const s = (key: string) => t(`experiments.waterhammer.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("blink")}</p>
      {pipe && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ClosingChart pipe={pipe} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\Delta p = \frac{2\,\varrho\,L\,v}{t_\text{c}}`}
        reads={w("slow")}
        symbols={[
          { tex: String.raw`\Delta p`, meaning: s("dp"), unit: "Pa" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`t_\text{c}`, meaning: s("tc"), unit: "s" },
        ]}
      />
    </>
  );
}
