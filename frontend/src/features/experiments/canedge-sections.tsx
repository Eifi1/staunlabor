/**
 * The text below the can on its edge: `CanedgeModel`, `CanedgeComputed`, `CanedgeTrick`. The page holds the state and the
 * play, `canedge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./canedge-views";
import type { Setup } from "./simulate/canedge";

/** The trick's three fillings, ml: none, a third, full. */
const WATERS = [0, 110, 330] as const;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.canedge.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function CanedgeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("step")}</p>
      <Equation
        tex={String.raw`\begin{gathered} 0 < x < b \\ x = \frac{m\,x_D + M\,x_W}{m + M} \end{gathered}`}
        reads={m("rule")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "b", meaning: s("b"), unit: "mm" },
          { tex: "m", meaning: s("m"), unit: "g" },
          { tex: "M", meaning: s("M"), unit: "g" },
          { tex: "x_D", meaning: s("xD"), unit: "mm" },
          { tex: "x_W", meaning: s("xW"), unit: "mm" },
        ]}
      />
      <p>{m("water")}</p>
      <p>{m("numbers")}</p>
      <p>{m("tall")}</p>
      <p>{m("chance")}</p>
      <p>{m("real")}</p>
      <Linked text={m("forks")} exhibit="forks" />
      <Linked text={m("crane")} exhibit="crane" />
    </>
  );
}

export function CanedgeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("tilt_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \beta = {} & \arctan\frac{u}{a} \\ & {} - \arcsin\frac{R - \varrho}{\sqrt{a^2 + u^2}} \end{aligned}`}
        reads={c("tilt")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: "a", meaning: s("a"), unit: "mm" },
          { tex: "u", meaning: s("u"), unit: "mm" },
          { tex: "R", meaning: s("R"), unit: "mm" },
          { tex: String.raw`\varrho`, meaning: s("rho"), unit: "mm" },
        ]}
      />
      <p>{c("slices_intro")}</p>
      <Equation
        tex={String.raw`A = r^2 \arccos\frac{q}{r} - q\sqrt{r^2 - q^2}`}
        reads={c("slices")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "mm²" },
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: "q", meaning: s("q"), unit: "mm" },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's three cans, once the start's can is known. */
export function CanedgeTrick({ start }: { start: Setup | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView can="330" shellG={start.shell_g} waters={WATERS} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("try")}</p>
    </>
  );
}
