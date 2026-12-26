/**
 * The text below the play on the fence that sings back: `PicketfenceModel`, `PicketfenceComputed`, `PicketfenceTrick`. The page holds
 * the state and the play, `picketfence-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./picketfence-views";
import { figures, type Fence } from "./simulate/picketfence";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.picketfence.${part}.${key}`);
}

/** The way to a picket and the tone of two neighbours. */
function EchoEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`r_n = \sqrt{a^2 + (b + n\,d)^2}`}
        reads={m("path")}
        symbols={[
          { tex: "r_n", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`f_n = \frac{c}{2\,(r_{n+1} - r_n)}`}
        reads={m("pitch")}
        symbols={[
          { tex: "f_n", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "r_n", meaning: s("r"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The spacing on the line of sight, and the lowest note. */
function AngleEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`f_n = \frac{c}{2\,d\,\sin\theta}`}
        reads={m("angle")}
        symbols={[
          { tex: "f_n", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`f_0 = \frac{c}{2\,d}`}
        reads={m("floor")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
    </>
  );
}

export function PicketfenceModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <EchoEquations />
      <p>{m("numbers")}</p>
      <AngleEquations />
      <p>{m("in_line")}</p>
      <p>{m("oppel")}</p>
      <p>{m("crawford")}</p>
    </>
  );
}

export function PicketfenceComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sin\theta = \frac{x_n + x_{n+1}}{r_n + r_{n+1}} \\[4pt] x_n = b + n\,d \end{gathered}`}
        reads={c("sight")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "x_n", meaning: s("x"), unit: "m" },
          { tex: "r_n", meaning: s("r"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function PicketfenceTrick({ fence }: { fence: Fence | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("place")}</p>
      {fence && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView fence={fence} shown={figures(fence)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.picketfence.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>
        {w("stairs")} <TextLink href={exhibitEntry("stairs").path}>{t("experiments.exhibits.stairs.title")}</TextLink>
      </p>
    </>
  );
}
