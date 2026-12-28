/**
 * The text below the play on the woodpecker's blow: `WoodpeckerModel`, `WoodpeckerComputed`, `WoodpeckerTrick`. The page holds the state
 * and the play, `woodpecker-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LengthChart } from "./woodpecker-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.woodpecker.${part}.${key}`);
}

/** The legend's entries, by the symbol's name in the catalogue. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    slowing: { tex: "a", meaning: s("a"), unit: "m/s²" },
    speed: { tex: "v", meaning: s("v"), unit: "m/s" },
    mass: { tex: "m", meaning: s("m"), unit: "kg" },
    wood: { tex: "k", meaning: s("k"), unit: "N/m" },
    both: { tex: "K", meaning: s("K"), unit: "N/m" },
    give: { tex: "C", meaning: s("C"), unit: "m/N" },
  };
}

/** A sentence that leads to another exhibit, and its name. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** How hard the head is stopped, how long it takes, and how deep the hole gets. */
function BlowEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} a &= v\,\sqrt{\frac{k}{m}} \\[4pt] t &= \frac{\pi}{2}\,\sqrt{\frac{m}{k}} \end{aligned}`}
        reads={m("stop")}
        symbols={[by.slowing, by.speed, by.wood, by.mass, { tex: "t", meaning: s("t"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`d = \frac{m\,a}{k}`}
        reads={m("hole")}
        symbols={[{ tex: "d", meaning: s("d"), unit: "m" }, by.mass, by.slowing, by.wood]}
      />
    </>
  );
}

/** What a cushion changes, and the speed that makes up for it. */
function CushionEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <Equation tex={String.raw`K = \frac{k}{1 + k\,C}`} reads={m("cushion")} symbols={[by.both, by.wood, by.give]} />
      <Equation
        tex={String.raw`v' = v\,\sqrt{1 + k\,C}`}
        reads={m("faster")}
        symbols={[{ tex: "v'", meaning: s("vC"), unit: "m/s" }, by.speed, by.wood, by.give]}
      />
    </>
  );
}

export function WoodpeckerModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <BlowEquations />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`p = \tfrac{1}{2}\,\rho\,a\,L`}
        reads={m("pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          by.slowing,
          { tex: "L", meaning: s("L"), unit: "m" },
        ]}
      />
      <p>{m("threshold")}</p>
      <CushionEquations />
      <p>{m("same")}</p>
      <Linked text={m("to_hammernail")} exhibit="hammernail" />
      <Linked text={m("to_airbag")} exhibit="airbag" />
    </>
  );
}

export function WoodpeckerComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const by = useSymbols();
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`m\,\frac{d^2x}{dt^2} = -K\,x`}
        reads={c("system")}
        symbols={[
          by.mass,
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("time"), unit: "s" },
          by.both,
        ]}
      />
      <p>{c("fitted")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WoodpeckerTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LengthChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("cushion")}</p>
      <p>{w("open")}</p>
      <Linked text={w("to_scaling")} exhibit="scaling" />
    </>
  );
}
