/**
 * The text below the forgetting memory's play: `DramModel`, `DramComputed`, `DramTrick`. The page holds the state and the
 * play, `dram-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WeakChart } from "./dram-views";

/** The leak, and what reading makes of what is left. */
function CellEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dram.model.${key}`);
  const s = (key: string) => t(`experiments.dram.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`V = V_0 \cdot 2^{-t/T}`}
        reads={m("leak")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "V" },
          { tex: "V_0", meaning: s("V0"), unit: "V" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("read")}</p>
      <Equation
        tex={String.raw`\Delta V = \left(V - \frac{V_0}{2}\right)\frac{C}{C + C_L}`}
        reads={m("nudge")}
        symbols={[
          { tex: String.raw`\Delta V`, meaning: s("dV"), unit: "V" },
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "C_L", meaning: s("CL"), unit: "F" },
        ]}
      />
    </>
  );
}

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["hamming", "to_hamming"],
    ["transistor", "to_transistor"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.dram.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function DramModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.dram.model.${key}`);
  const s = (key: string) => t(`experiments.dram.symbols.${key}`);
  return (
    <>
      <p>{m("answer")}</p>
      <CellEquations />
      <p>{m("electrons")}</p>
      <Equation
        tex={String.raw`T = T_{45}\,e^{-0.0498\,(\theta - 45)}`}
        reads={m("warmth")}
        symbols={[
          { tex: "T_{45}", meaning: s("T45"), unit: "s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" },
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("cold")}</p>
      <Neighbours />
    </>
  );
}

export function DramComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.dram.computed.${key}`);
  const s = (key: string) => t(`experiments.dram.symbols.${key}`);
  return (
    <>
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`b = \frac{N\,t_z}{I}`}
        reads={c("busy")}
        symbols={[
          { tex: "b", meaning: s("b") },
          { tex: "N", meaning: s("N") },
          { tex: "t_z", meaning: s("tz"), unit: "s" },
          { tex: "I", meaning: s("I"), unit: "s" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DramTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.dram.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("pace")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WeakChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("margin")}</p>
    </>
  );
}
