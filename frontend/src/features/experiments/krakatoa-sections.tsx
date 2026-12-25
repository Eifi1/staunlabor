/**
 * The text below the play of the bang round the world: `KrakatoaModel`, `KrakatoaComputed`, `KrakatoaTrick`.
 *
 * Apart from `krakatoa-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `krakatoa-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./krakatoa-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.krakatoa.${part}.${key}`);
}

/** The way on the ball, the passages, the ring's length and the speed. */
function WaveEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const angle = { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" };
  const radius = { tex: "R", meaning: s("R"), unit: "km" };
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned}\cos\theta ={}& \sin\varphi_1\sin\varphi_2\\ &+ \cos\varphi_1\cos\varphi_2\cos\Delta\lambda\end{aligned}`}
        reads={m("angle")}
        symbols={[
          angle,
          { tex: String.raw`\varphi_1, \varphi_2`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\Delta\lambda`, meaning: s("dlambda"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} t_{\text{I, III} \dots} &= \frac{(2\pi k + \theta)\,R}{c + w}\\[4pt] t_{\text{II, IV} \dots} &= \frac{(2\pi (k + 1) - \theta)\,R}{c - w}\end{aligned}`}
        reads={m("passages")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "k", meaning: s("k") },
          angle,
          radius,
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
        ]}
      />
      <p>{m("one_speed")}</p>
      <p>{m("with_wind")}</p>
      <Equation
        tex={String.raw`U = 2\pi R\,\sin\frac{s}{R}`}
        reads={m("ring")}
        symbols={[{ tex: "U", meaning: s("U"), unit: "km" }, { tex: "s", meaning: s("s"), unit: "km" }, radius]}
      />
      <Equation
        tex={String.raw`c = 331.3\ \tfrac{\text{m}}{\text{s}}\,\sqrt{\frac{T}{273.15\ \text{K}}}`}
        reads={m("sound")}
        symbols={[
          { tex: "c", meaning: s("c_sound"), unit: "m/s" },
          { tex: "T", meaning: s("T"), unit: "K" },
        ]}
      />
    </>
  );
}

export function KrakatoaModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("wave")}</p>
      <WaveEquations />
      <p>{m("ear")}</p>
      <p>{m("tonga")}</p>
      <p>
        {m("quake_link")} <TextLink href={exhibitEntry("quake").path}>{t("experiments.exhibits.quake.title")}</TextLink>
      </p>
    </>
  );
}

export function KrakatoaComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const speed = { tex: "c", meaning: s("c"), unit: "m/s" };
  const wind = { tex: "w", meaning: s("w"), unit: "m/s" };
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`c(\beta) = c + w\,\cos(\beta - \beta_0)`}
        reads={c("front")}
        symbols={[
          { tex: String.raw`c(\beta)`, meaning: s("c_beta"), unit: "m/s" },
          speed,
          wind,
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\beta_0`, meaning: s("beta0"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`c \pm w = \frac{\sum s_n^2}{\sum s_n\,t_n}`}
        reads={c("fit")}
        symbols={[
          speed,
          wind,
          { tex: "s_n", meaning: s("sn"), unit: "m" },
          { tex: "t_n", meaning: s("tn"), unit: "s" },
        ]}
      />
      <p>{c("records")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function KrakatoaTrick() {
  const w = useWords("sweet");
  const caption = useWords("trick")("caption");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("ring")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{caption}</figcaption>
      </figure>
      <p>{w("nature")}</p>
    </>
  );
}
