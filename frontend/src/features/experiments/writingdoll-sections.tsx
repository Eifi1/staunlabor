/**
 * The text below the play on the machine that writes: `WritingdollModel`, `WritingdollComputed`, `WritingdollTrick`. The page holds the
 * state and the play, `writingdoll-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { WritingdollRequest } from "@/shared/types/experiments";
import { exhibitEntry } from "./exhibits";
import { word, work } from "./simulate/writingdoll";
import { TrickView } from "./writingdoll-views";

/** The trick's three machines: how many pieces of writing share a disc. */
const TRICK_PIECES = [1, 8, 40] as const;

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.writingdoll.${part}.${key}`);
}

/** The rim from the hand's way, and how steep it is. */
function RimEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`r(\theta) = r_0 + \frac{x(\theta)}{L}`}
        reads={m("rim")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: "r_0", meaning: s("r0"), unit: "mm" },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "L", meaning: s("L") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`\theta = \frac{2\pi}{n}\,u`}
        reads={m("turn")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "n", meaning: s("n") },
          { tex: "u", meaning: s("u") },
        ]}
      />
    </>
  );
}

/** How steep the rim is, and what a round tip loses at a corner. */
function TipEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\tan\alpha = \frac{1}{r}\,\frac{\mathrm{d}r}{\mathrm{d}\theta}`}
        reads={m("steep")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
        ]}
      />
      <p>{m("round")}</p>
      <Equation
        tex={String.raw`\Delta \approx L\,\rho\left(\frac{1}{\cos\alpha} - 1\right)`}
        reads={m("loss")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "mm" },
          { tex: "L", meaning: s("L") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "mm" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
    </>
  );
}

export function WritingdollModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <RimEquations />
      <p>{m("lift")}</p>
      <TipEquations />
      <p>{m("numbers")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function WritingdollComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const shared = [
    { tex: "r", meaning: s("r"), unit: "mm" },
    { tex: "k", meaning: s("k"), unit: "mm" },
    { tex: String.raw`\rho`, meaning: s("rho"), unit: "mm" },
    { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
    { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
  ];
  return (
    <>
      <p>{c("places")}</p>
      <Equation
        tex={String.raw`\begin{gathered} k(\theta) = \min_{\varphi}\bigl(r\cos\varphi \\ {} - \sqrt{\rho^2 - r^2\sin^2\varphi}\,\bigr) \\[4pt] r = r(\theta + \varphi) \end{gathered}`}
        reads={c("cut")}
        symbols={shared}
      />
      <Equation
        tex={String.raw`\begin{gathered} r'(\theta) = \max_{\varphi}\bigl(k\cos\varphi \\ {} + \sqrt{\rho^2 - k^2\sin^2\varphi}\,\bigr) \\[4pt] k = k(\theta + \varphi) \end{gathered}`}
        reads={c("rest")}
        symbols={[{ tex: "r'", meaning: s("felt"), unit: "mm" }, ...shared.slice(1)]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function WritingdollTrick({ start }: { start: WritingdollRequest | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  const works = useMemo(
    () =>
      start &&
      TRICK_PIECES.map((pieces) => ({
        pieces,
        work: work(word(start.shape), { base_mm: start.base_mm, tip_mm: start.tip_mm, pieces }),
      })),
    [start],
  );
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("room")}</p>
      {works && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView works={works} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.writingdoll.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("letters")}</p>
      <p>
        {w("epicycles")}{" "}
        <TextLink href={exhibitEntry("epicycles").path}>{t("experiments.exhibits.epicycles.title")}</TextLink>
      </p>
      <p>
        {w("robotarm")}{" "}
        <TextLink href={exhibitEntry("robotarm").path}>{t("experiments.exhibits.robotarm.title")}</TextLink>
      </p>
    </>
  );
}
