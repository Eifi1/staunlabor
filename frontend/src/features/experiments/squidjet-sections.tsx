/**
 * The text below the play on the squid as a rocket: `SquidjetModel`, `SquidjetComputed`, `SquidjetTrick`. The page holds the state and the
 * play, `squidjet-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Swim } from "./simulate/squidjet";
import { TrickView } from "./squidjet-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.squidjet.${part}.${key}`);
}

/** The push of the jet, and what the refill takes back. */
function PushEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`F = q\,u`}
        reads={m("push")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "q", meaning: s("q"), unit: "kg/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`v_2 = v_1\,\frac{m + a}{m + w + a}`}
        reads={m("refill")}
        symbols={[
          { tex: "v_2", meaning: s("v2"), unit: "m/s" },
          { tex: "v_1", meaning: s("v1"), unit: "m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "w", meaning: s("w"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "kg" },
        ]}
      />
    </>
  );
}

export function SquidjetModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PushEquations />
      <p>{m("numbers")}</p>
      <p>{m("again")}</p>
      <p>{m("measured")}</p>
      <p>{m("chosen")}</p>
    </>
  );
}

export function SquidjetComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} M\,\frac{\mathrm{d}v}{\mathrm{d}t} &= q\,u - D \\[4pt] M\,\frac{\mathrm{d}v}{\mathrm{d}t} &= -q\,v - D \end{aligned}`}
        reads={c("motion")}
        symbols={[
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "q", meaning: s("q"), unit: "kg/s" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "D", meaning: s("D"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`D = \tfrac{1}{2}\,\rho\,C\,A\,v^2`}
        reads={c("drag")}
        symbols={[
          { tex: "D", meaning: s("D"), unit: "N" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "C", meaning: s("C") },
          { tex: "A", meaning: s("A"), unit: "m²" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["rocket", "rocketequation", "propeller"];

export function SquidjetTrick({ swim }: { swim: Swim | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const s = useWords("symbols");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("price")}</p>
      <Equation
        tex={String.raw`E = \tfrac{1}{2}\,w\,u^2 = \frac{p^2}{2\,w}`}
        reads={w("work")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "w", meaning: s("w"), unit: "kg" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "p", meaning: s("p"), unit: "kg·m/s" },
        ]}
      />
      {swim && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView swim={swim} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.squidjet.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("same")}</p>
      <p>{w("fish")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
