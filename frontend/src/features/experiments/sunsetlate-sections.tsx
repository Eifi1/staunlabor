/**
 * The text below the play of the Sun that has already set: `SunsetlateModel`, `SunsetlateComputed`, `SunsetlateTrick`.
 *
 * Apart from `sunsetlate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `sunsetlate-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LiftChart, RayView } from "./sunsetlate-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sunsetlate.${part}.${key}`);
}

/** The exhibits this one leans on: the last bit's colour, the day's length, the sky's. */
const LINKS = ["greenflash", "seasons", "sky"] as const;

export function SunsetlateModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} R_{10} &= \cot\!\left(a + \frac{7.31}{a + 4.4}\right) \\ R &= R_{10} \cdot \frac{283}{273 + T} \end{aligned}`}
        reads={m("lift")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "′" },
          { tex: "R_{10}", meaning: s("R10"), unit: "′" },
          { tex: "a", meaning: s("a"), unit: "°" },
          { tex: "T", meaning: s("T"), unit: "°C" },
        ]}
      />
      <p>{m("shape")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h_0 &= -s \\ h_1 &= -s - R_0 \end{aligned}`}
        reads={m("heights")}
        symbols={[
          { tex: "h_0", meaning: s("h0"), unit: "′" },
          { tex: "h_1", meaning: s("h1"), unit: "′" },
          { tex: "s", meaning: s("s"), unit: "′" },
          { tex: "R_0", meaning: s("R0"), unit: "′" },
        ]}
      />
      <p>{m("latitude")}</p>
      <p>{m("polar")}</p>
      <p>{m("real")}</p>
      <p>{m("light")}</p>
      {LINKS.map((id) => (
        <p key={id}>
          {m(`${id}_link`)} <TextLink href={exhibitEntry(id).path}>{t(`experiments.exhibits.${id}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function SunsetlateComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \cos H(h) &= \frac{\sin h - \sin\varphi\,\sin\delta}{\cos\varphi\,\cos\delta} \\ \Delta t &= 4 \cdot \bigl(H(h_1) - H(h_0)\bigr) \end{aligned}`}
        reads={c("time")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "°" },
          { tex: "h", meaning: s("h"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "min" },
        ]}
      />
      <p>{c("outline")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SunsetlateTrick() {
  const w = useWords("sweet");
  const c = useWords("captions");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RayView />
        <figcaption className="text-center text-caption text-muted">{c("ray")}</figcaption>
      </figure>
      <p>{w("flat")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LiftChart />
        <figcaption className="text-center text-caption text-muted">{c("chart")}</figcaption>
      </figure>
    </>
  );
}
