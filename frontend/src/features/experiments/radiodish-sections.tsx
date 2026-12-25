/**
 * The text below the play of a telescope as large as the earth: `RadiodishModel`, `RadiodishComputed`, `RadiodishTrick`.
 *
 * Apart from `radiodish-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `radiodish-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./radiodish-views";
import type { Watch } from "./simulate/radiodish";

export function RadiodishModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.radiodish.model.${key}`);
  const s = (key: string) => t(`experiments.radiodish.symbols.${key}`);
  const lambda = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" };
  return (
    <>
      <p>{m("sharp_intro")}</p>
      <Equation
        tex={String.raw`\theta = \frac{\lambda}{B}`}
        reads={m("sharp")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          lambda,
          { tex: "B", meaning: s("B"), unit: "m" },
        ]}
      />
      <p>{m("sharp_numbers")}</p>
      <p>{m("pair_intro")}</p>
      <Equation
        tex={String.raw`u = \frac{E}{\lambda}, \qquad v = \frac{N}{\lambda}`}
        reads={m("pair")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "1/rad" },
          { tex: "v", meaning: s("v"), unit: "1/rad" },
          { tex: "E", meaning: s("E"), unit: "m" },
          { tex: "N", meaning: s("N"), unit: "m" },
          lambda,
        ]}
      />
      <p>{m("pair_numbers")}</p>
      <Equation
        tex={String.raw`V(u, v) = \sum_k b_k\, e^{-2\pi i\,(u x_k + v y_k)}`}
        reads={m("stripe")}
        symbols={[
          { tex: "V", meaning: s("V") },
          { tex: "b_k", meaning: s("b") },
          { tex: "x_k", meaning: s("x"), unit: "rad" },
          { tex: "y_k", meaning: s("y"), unit: "rad" },
          { tex: "u", meaning: s("u"), unit: "1/rad" },
          { tex: "v", meaning: s("v"), unit: "1/rad" },
        ]}
      />
      <p>{m("turn")}</p>
      <p>{m("out")}</p>
    </>
  );
}

export function RadiodishComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.radiodish.computed.${key}`);
  const s = (key: string) => t(`experiments.radiodish.symbols.${key}`);
  return (
    <>
      <p>{c("places")}</p>
      <Equation
        tex={String.raw`\begin{aligned}
          E &= X \sin H + Y \cos H \\
          N &= Z \cos\delta \\
            &\quad - (X \cos H - Y \sin H) \sin\delta
        \end{aligned}`}
        reads={c("seen")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "m" },
          { tex: "N", meaning: s("N"), unit: "m" },
          { tex: "X, Y, Z", meaning: s("XYZ"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "°" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
        ]}
      />
      <p>{c("sky")}</p>
      <Equation
        tex={String.raw`\begin{aligned}
          I(x, y) = \sum_j w_j\, \mathrm{Re}\big[&V_j \\
            &\cdot e^{2\pi i\,(u_j x + v_j y)}\big]
        \end{aligned}`}
        reads={c("add")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: "x, y", meaning: s("xy"), unit: "rad" },
          { tex: "w_j", meaning: s("w") },
          { tex: "V_j", meaning: s("V") },
          { tex: "u_j, v_j", meaning: s("uv"), unit: "1/rad" },
        ]}
      />
      <p>{c("clean")}</p>
    </>
  );
}

export function RadiodishTrick({ start }: { start: Watch | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.radiodish.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("turn")}</p>
      <p>{w("answer")}</p>
      <p>
        {w("hole")}{" "}
        <TextLink href={exhibitEntry("blackhole").path}>{t("experiments.exhibits.blackhole.title")}</TextLink>
      </p>
      <p>
        {w("pixels")} <TextLink href={exhibitEntry("pixels").path}>{t("experiments.exhibits.pixels.title")}</TextLink>
      </p>
    </>
  );
}
