/**
 * The text below the play of the sound that takes aim: `SoundbeamModel`, `SoundbeamComputed`, `SoundbeamTrick`.
 *
 * Apart from `soundbeam-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `soundbeam-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ArrowsView } from "./soundbeam-views";

/** The words of one part of the page, and its symbols, each with its meaning and unit. */
function useWords(part: "model" | "computed") {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.soundbeam.symbols.${key}`);
  return {
    m: (key: string) => t(`experiments.soundbeam.${part}.${key}`),
    is: {
      x: { tex: "x", meaning: s("x"), unit: "m" },
      d: { tex: "d", meaning: s("d"), unit: "m" },
      theta: { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
      aim: { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
      c: { tex: "c", meaning: s("c"), unit: "m/s" },
      tau: { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
      q: { tex: "q", meaning: s("q") },
      f: { tex: "f", meaning: s("f"), unit: "Hz" },
      wave: { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
      A: { tex: "A", meaning: s("A") },
      N: { tex: "N", meaning: s("N") },
      m: { tex: "m", meaning: s("m") },
      L: { tex: "L", meaning: s("L"), unit: "dB" },
      p: { tex: "p", meaning: s("p") },
      n: { tex: "n", meaning: s("n") },
      r: { tex: "r_n", meaning: s("rn"), unit: "m" },
      r0: { tex: "r", meaning: s("r"), unit: "m" },
      t: { tex: "t", meaning: s("t"), unit: "s" },
    },
  };
}

/** The shorter way, and the direction in which the delay makes up for it. */
function AimEquations() {
  const { m, is } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex={String.raw`x = d \sin\theta`} reads={m("way")} symbols={[is.x, is.d, is.theta]} />
      <Equation tex={String.raw`c\,\tau = d \sin\theta_0`} reads={m("aim")} symbols={[is.c, is.tau, is.d, is.aim]} />
    </>
  );
}

/** What is left in any other direction, how wide the beam is, and when there is a second. */
function PatternEquations() {
  const { m, is } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} q &= \frac{d \sin\theta}{\lambda} - f\tau \\ A &= \left| \frac{\sin(N\pi q)}{N \sin(\pi q)} \right| \end{aligned}`}
        reads={m("share")}
        symbols={[is.q, is.d, is.theta, is.wave, is.f, is.tau, is.A, is.N]}
      />
      <Equation
        tex={String.raw`\sin\theta = \sin\theta_0 \pm \frac{\lambda}{N d}`}
        reads={m("edges")}
        symbols={[is.theta, is.aim, is.wave, is.N, is.d]}
      />
      <Equation
        tex={String.raw`\sin\theta = \sin\theta_0 + m\,\frac{\lambda}{d}`}
        reads={m("second")}
        symbols={[is.theta, is.aim, is.m, is.wave, is.d]}
      />
    </>
  );
}

export function SoundbeamModel() {
  const { t } = useTranslation();
  const { m } = useWords("model");
  return (
    <>
      <AimEquations />
      <PatternEquations />
      <p>{m("low")}</p>
      <p>{m("elsewhere")}</p>
      <p>
        {m("links")} <TextLink href={exhibitEntry("slits").path}>{t("experiments.exhibits.slits.title")}</TextLink>
        {" · "}
        <TextLink href={exhibitEntry("silence").path}>{t("experiments.exhibits.silence.title")}</TextLink>
      </p>
    </>
  );
}

export function SoundbeamComputed() {
  const { m, is } = useWords("computed");
  return (
    <>
      <p>{m("closed")}</p>
      <Equation tex={String.raw`L = 20 \log_{10} A`} reads={m("level")} symbols={[is.L, is.A]} />
      <Equation
        tex={String.raw`p = \frac{1}{N} \sum_{n} \frac{r}{r_n} \cos 2\pi f \left(t - n\tau - \frac{r_n}{c}\right)`}
        reads={m("picture")}
        symbols={[is.p, is.N, is.n, is.r0, is.r, is.f, is.t, is.tau, is.c]}
      />
      <p>{m("left_out")}</p>
    </>
  );
}

export function SoundbeamTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.soundbeam.sweet.${key}`);
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <ArrowsView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("pitch")}</p>
      <p>{w("apart")}</p>
    </>
  );
}
