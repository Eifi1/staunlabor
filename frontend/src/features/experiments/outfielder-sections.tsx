/**
 * The text below the play on catching a high ball: `OutfielderModel`, `OutfielderComputed`, `OutfielderTrick`. The page holds the state and
 * the play, `outfielder-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./outfielder-views";
import type { Throw } from "./simulate/outfielder";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.outfielder.${part}.${key}`);
}

export function OutfielderModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const gaze = { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" };
  const time = { tex: "t", meaning: s("t"), unit: "s" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\tan\alpha = \frac{y}{r}`}
        reads={m("image")}
        symbols={[gaze, { tex: "y", meaning: s("y"), unit: "m" }, { tex: "r", meaning: s("r"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`\tan\alpha = \frac{g}{2\,v_x}\,t`}
        reads={m("chapman")}
        symbols={[
          gaze,
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "v_x", meaning: s("vx"), unit: "m/s" },
          time,
        ]}
      />
      <Equation
        tex={String.raw`\frac{\mathrm{d}^2(\tan\alpha)}{\mathrm{d}t^2} = 0`}
        reads={m("rule")}
        symbols={[gaze, time]}
      />
      <p>{m("why")}</p>
      <p>{m("numbers")}</p>
      <p>{m("air")}</p>
      <p>{m("studies")}</p>
    </>
  );
}

export function OutfielderComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("ball")}</p>
      <Equation
        tex={String.raw`\vec a = \vec g - k\,|\vec v|\,\vec v`}
        reads={c("drag")}
        symbols={[
          { tex: String.raw`\vec a`, meaning: s("a"), unit: "m/s²" },
          { tex: String.raw`\vec g`, meaning: s("g"), unit: "m/s²" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \dot u &= a_x + \frac{r\,a_y}{y} \\[4pt] &\quad - \frac{2\,v_y\,\dot r}{y} + \frac{2\,\dot r^2}{r} \end{aligned}`}
        reads={c("wanted")}
        symbols={[
          { tex: String.raw`\dot u`, meaning: s("u"), unit: "m/s²" },
          { tex: "a_x", meaning: s("ax"), unit: "m/s²" },
          { tex: "a_y", meaning: s("ay"), unit: "m/s²" },
          { tex: "v_y", meaning: s("vy"), unit: "m/s" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\dot r`, meaning: s("rdot"), unit: "m/s" },
        ]}
      />
      <p>{c("legs")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function OutfielderTrick({ start }: { start: Throw | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("see")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.outfielder.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("angle")}</p>
      <p>
        {w("rulerdrop")}{" "}
        <TextLink href={exhibitEntry("rulerdrop").path}>{t("experiments.exhibits.rulerdrop.title")}</TextLink>
      </p>
      <p>
        {w("golfball")}{" "}
        <TextLink href={exhibitEntry("golfball").path}>{t("experiments.exhibits.golfball.title")}</TextLink>
      </p>
    </>
  );
}
