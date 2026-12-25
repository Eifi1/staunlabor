/**
 * The text below the play of the stripes behind a window: `BarberpoleModel`, `BarberpoleComputed`, `BarberpoleTrick`.
 *
 * Apart from `barberpole-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `barberpole-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ThreeWindowsView } from "./barberpole-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.barberpole.${part}.${key}`);
}

/** The symbols more than one formula has. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s: { tex: "s", meaning: s("s"), unit: "cm/s" },
    theta: { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
    period: { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "cm" },
    w: { tex: "w", meaning: s("w"), unit: "cm" },
    h: { tex: "h", meaning: s("h"), unit: "cm" },
    up: { tex: "u", meaning: s("u"), unit: "cm/s" },
    along: { tex: "q", meaning: s("q"), unit: "cm/s" },
    ups: { tex: "N_u", meaning: s("Nu"), unit: "" },
    alongs: { tex: "N_q", meaning: s("Nq"), unit: "" },
  };
}

/** What shows of the sheet, and what an end does on either kind of edge. */
function MotionEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const { s: across, theta, up, along } = useSymbols();
  return (
    <>
      <p>{m("across")}</p>
      <Equation
        tex={String.raw`s = V\cos\beta`}
        reads={m("part")}
        symbols={[
          across,
          { tex: "V", meaning: s("V"), unit: "cm/s" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
        ]}
      />
      <p>{m("ends")}</p>
      <Equation
        tex={String.raw`\begin{aligned} u &= \frac{s}{\cos\theta} \\ q &= \frac{s}{\sin\theta} \end{aligned}`}
        reads={m("edges")}
        symbols={[up, along, across, theta]}
      />
    </>
  );
}

/** How many ends there are, and which way they go on average. */
function MeanEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const { s: across, theta, period, w, h, up, along, ups, alongs } = useSymbols();
  return (
    <>
      <p>{m("count")}</p>
      <Equation
        tex={String.raw`\begin{aligned} N_u &= \frac{2\,h\cos\theta}{\lambda} \\ N_q &= \frac{2\,w\sin\theta}{\lambda} \end{aligned}`}
        reads={m("numbers")}
        symbols={[ups, alongs, h, w, theta, period]}
      />
      <Equation
        tex={String.raw`\begin{gathered} N_u\,u = \frac{2\,h\,s}{\lambda}, \quad N_q\,q = \frac{2\,w\,s}{\lambda} \\ \tan\varphi = \frac{N_u\,u}{N_q\,q} = \frac{h}{w} \end{gathered}`}
        reads={m("diagonal")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          ups,
          alongs,
          up,
          along,
          h,
          w,
          across,
          period,
        ]}
      />
      <p>{m("round")}</p>
    </>
  );
}

export function BarberpoleModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <MotionEquations />
      <MeanEquations />
      <p>{m("cells")}</p>
      <p>{m("people")}</p>
      <p>
        {m("shepard_link")}{" "}
        <TextLink href={exhibitEntry("shepard").path}>{t("experiments.exhibits.shepard.title")}</TextLink>
      </p>
    </>
  );
}

export function BarberpoleComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const { s: across, theta, period } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} d_k = d_0 + k\,\lambda \\ d_0 = (x\sin\theta + y\cos\theta) \bmod \lambda \end{gathered}`}
        reads={c("places")}
        symbols={[
          { tex: "d_k", meaning: s("dk"), unit: "cm" },
          { tex: "k", meaning: s("k"), unit: "" },
          { tex: "x, y", meaning: s("xy"), unit: "cm" },
          theta,
          period,
        ]}
      />
      <p>{c("crossed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} V_x\sin\theta + V_y\cos\theta = s \\ V_x\sin\theta - V_y\cos\theta = r \\ V_x = \frac{s + r}{2\sin\theta}, \quad V_y = \frac{s - r}{2\cos\theta} \end{gathered}`}
        reads={c("shared")}
        symbols={[
          { tex: "V_x, V_y", meaning: s("Vxy"), unit: "cm/s" },
          across,
          { tex: "r", meaning: s("r"), unit: "cm/s" },
          theta,
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function BarberpoleTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("ends")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThreeWindowsView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.barberpole.three.caption")}
        </figcaption>
      </figure>
      <p>{w("nothing")}</p>
    </>
  );
}
