/**
 * The text below the pulled reel's play: `YoyoModel`, `YoyoComputed`, `YoyoTrick`.
 *
 * Apart from `yoyo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `yoyo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LineView } from "./yoyo-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.yoyo.${part}.${key}`);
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

/** Rolling: the thread's lever about the foot, and the angle at which it has none. */
function RollEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} &(1 + c)\,m\,R^2\,\frac{a}{R} \\ &\quad = T\,(R\cos\alpha - r) \\ &a = \frac{T}{(1 + c)\,m}\left(\cos\alpha - \frac{r}{R}\right) \end{aligned}`}
        reads={m("lever")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "c", meaning: s("c") },
        ]}
      />
      <Equation
        tex={String.raw`\cos\alpha_0 = \frac{r}{R}`}
        reads={m("turning")}
        symbols={[
          { tex: String.raw`\alpha_0`, meaning: s("alpha0"), unit: "°" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** The friction rolling takes, the most the floor gives, and what happens past it. */
function SlipEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} F &= T\,\frac{c\cos\alpha + r/R}{1 + c} \\ F &\le \mu\,(m\,g - T\sin\alpha) \end{aligned}`}
        reads={m("friction")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "c", meaning: s("c") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} F &= \mu\,(m\,g - T\sin\alpha) \\ m\,a &= T\cos\alpha - F \\ c\,m\,R^2\,\dot\omega &= T\,r - F\,R \end{aligned}`}
        reads={m("slip")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: String.raw`\dot\omega`, meaning: s("omega"), unit: "rad/s²" },
        ]}
      />
      <p>{m("slip_numbers")}</p>
    </>
  );
}

export function YoyoModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <RollEquations />
      <SlipEquations />
      <p>{m("real")}</p>
      <Linked text={m("maxwell")} exhibit="maxwell" />
      <Linked text={m("cone")} exhibit="cone" />
    </>
  );
}

export function YoyoComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`x = \frac{a\,t^2}{2}, \qquad \varphi = \frac{\dot\omega\,t^2}{2}`}
        reads={c("path")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: String.raw`\dot\omega`, meaning: s("omega"), unit: "rad/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\ell = x\left(\cos\alpha - \frac{r}{R}\right)`}
        reads={c("hand")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function YoyoTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("foot")}</p>
      <p>{w("line")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LineView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.yoyo.line.caption")}</figcaption>
      </figure>
      <p>{w("faster")}</p>
    </>
  );
}
