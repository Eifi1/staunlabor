/**
 * The text below the afterimage's play: `AfterimageModel`, `AfterimageComputed`, `AfterimageTrick`.
 *
 * Apart from `afterimage-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `afterimage-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { ConesChart, HueChart } from "./afterimage-views";
import { exhibitEntry } from "./exhibits";
import { figures, type Stare } from "./simulate/afterimage";

/** What a colour gives the cones, and how they answer the grey afterwards. */
function ConeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.afterimage.model.${key}`);
  const s = (key: string) => t(`experiments.afterimage.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{pmatrix} L \\ M \\ S \end{pmatrix} = \begin{pmatrix} 0.3897 & 0.6890 & -0.0787 \\ -0.2298 & 1.1834 & 0.0464 \\ 0 & 0 & 1 \end{pmatrix} \begin{pmatrix} X \\ Y \\ Z \end{pmatrix}`}
        reads={m("cones")}
        symbols={[
          { tex: "L, M, S", meaning: s("LMS") },
          { tex: "X, Y, Z", meaning: s("XYZ") },
        ]}
      />
      <Equation
        tex={String.raw`a_k = \frac{1}{1 + s\,(i_k - 1)}, \qquad k = L, M, S`}
        reads={m("answer")}
        symbols={[
          { tex: "a_k", meaning: s("a") },
          { tex: "i_k", meaning: s("i") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("green")}</p>
    </>
  );
}

/** How it builds up and fades, and how large it is on a wall. */
function TimeAndSizeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.afterimage.model.${key}`);
  const s = (key: string) => t(`experiments.afterimage.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`s = \frac{30}{71}\left(1 - e^{-t/\tau}\right) e^{-t'/\tau}, \qquad \tau = 6\ \text{s}`}
        reads={m("time")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "t'", meaning: s("tp"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{m("time_numbers")}</p>
      <Equation
        tex={String.raw`\frac{B}{b} = \frac{D}{d}`}
        reads={m("wall")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{m("wall_note")}</p>
    </>
  );
}

export function AfterimageModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.afterimage.model.intro")}</p>
      <ConeEquations />
      <TimeAndSizeEquations />
      <p>{t("experiments.afterimage.model.dispute")}</p>
      <p>
        {t("experiments.afterimage.model.mixing")}{" "}
        <TextLink href={exhibitEntry("shadows").path}>{t("experiments.exhibits.shadows.title")}</TextLink>
      </p>
    </>
  );
}

export function AfterimageComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.afterimage.computed.${key}`);
  const s = (key: string) => t(`experiments.afterimage.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}s}{\mathrm{d}t} = \frac{s_\infty - s}{\tau}, \qquad s_\infty = \tfrac{30}{71},\; 0`}
        reads={c("rate")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: String.raw`s_\infty`, meaning: s("sinf") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AfterimageTrick({ stare }: { stare: Stare | null }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.afterimage.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      {stare && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ConesChart shown={figures(stare)} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.afterimage.cones.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("opposite")}</p>
      {stare && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HueChart hueDeg={stare.hue_deg} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.afterimage.hues.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("numbers")}</p>
    </>
  );
}
