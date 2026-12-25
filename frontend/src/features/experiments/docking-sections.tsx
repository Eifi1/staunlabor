/**
 * The text below the play of the ship that brakes to catch up: `DockingModel`, `DockingComputed`, `DockingTrick`.
 *
 * Apart from `docking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `docking-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { StartChart } from "./docking-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Approach } from "./simulate/docking";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.docking.${part}.${key}`);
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

/** What a push costs or brings in a lap, and the brake that closes a gap. */
function LapEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const push = { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" };
  const lap = { tex: "T", meaning: s("T"), unit: "s" };
  return (
    <>
      <Equation
        tex={String.raw`\Delta s = -3\,T\,\Delta v`}
        reads={m("shift")}
        symbols={[{ tex: String.raw`\Delta s`, meaning: s("ds"), unit: "m" }, lap, push]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\Delta v_{-} = \frac{L}{3\,k\,T}`}
        reads={m("brake")}
        symbols={[
          { tex: String.raw`\Delta v_{-}`, meaning: s("brake"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "k", meaning: s("k") },
          lap,
        ]}
      />
      <Equation
        tex={String.raw`h = \frac{4\,\Delta v}{n}`}
        reads={m("height")}
        symbols={[{ tex: "h", meaning: s("h_half"), unit: "m" }, push, { tex: "n", meaning: s("n"), unit: "1/s" }]}
      />
    </>
  );
}

export function DockingModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <LapEquations />
      <p>{m("front")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot s &= -2n\,\dot h \\ \ddot h &= 3n^2 h + 2n\,\dot s \end{aligned}`}
        reads={m("motion")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
        ]}
      />
      <p>{m("updown")}</p>
      <p>{m("hurry")}</p>
      <p>{m("real")}</p>
      <Linked text={m("orbit")} exhibit="orbit" />
      <Linked text={m("weightless")} exhibit="weightless" />
      <Linked text={m("slingshot")} exhibit="slingshot" />
    </>
  );
}

export function DockingComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} s &= -L + \frac{\Delta v}{n}\,(4\sin nt - 3nt) \\ h &= \frac{2\,\Delta v}{n}\,(1 - \cos nt) \end{aligned}`}
        reads={c("push")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("steps")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DockingTrick({ approach }: { approach: Approach | null }) {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("why")}</p>
      <p>{w("shorter")}</p>
      {approach && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <StartChart approach={approach} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.docking.chart.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("minutes")}</p>
      <p>{w("gemini")}</p>
    </>
  );
}
