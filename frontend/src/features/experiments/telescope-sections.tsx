/**
 * The text below the telescope's play: `TelescopeModel`, `TelescopeComputed`, `TelescopeTrick`.
 *
 * The page holds the state and the play, `telescope-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LimitChart } from "./telescope-views";

/** The words of the model and its symbols. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.telescope.model.${key}`),
    s: (key: string) => t(`experiments.telescope.symbols.${key}`),
  };
}

/** The small picture, and how much larger the eyepiece shows it. */
function PowerEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`h = f_1\,\alpha`}
        reads={m("picture")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "mm" },
          { tex: "f_1", meaning: s("f1"), unit: "mm" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
        ]}
      />
      <p>{m("picture_numbers")}</p>
      <Equation
        tex={String.raw`M = -\frac{f_1}{f_2}, \qquad L = f_1 + f_2`}
        reads={m("power")}
        symbols={[
          { tex: "M", meaning: s("M") },
          { tex: "f_1", meaning: s("f1"), unit: "mm" },
          { tex: "f_2", meaning: s("f2"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <p>{m("galilei")}</p>
    </>
  );
}

/** How much of the sky is seen, and how much light arrives. */
function FieldEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\varphi_{\mathrm{K}} = \frac{50^\circ}{|M|}, \qquad \varphi_{\mathrm{G}} = \frac{\max(p,\; D/|M|)}{L}`}
        reads={m("field")}
        symbols={[
          { tex: String.raw`\varphi_{\mathrm{K}}`, meaning: s("phiK"), unit: "°" },
          { tex: String.raw`\varphi_{\mathrm{G}}`, meaning: s("phiG"), unit: "rad" },
          { tex: "M", meaning: s("M") },
          { tex: "p", meaning: s("p"), unit: "mm" },
          { tex: "D", meaning: s("D"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <p>{m("field_numbers")}</p>
      <Equation
        tex={String.raw`d = \frac{D}{|M|}, \qquad G = \left(\frac{\min(D,\; |M|\,p)}{p}\right)^{2}`}
        reads={m("light")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "D", meaning: s("D"), unit: "mm" },
          { tex: "M", meaning: s("M") },
          { tex: "G", meaning: s("G") },
          { tex: "p", meaning: s("p"), unit: "mm" },
        ]}
      />
      <p>{m("light_numbers")}</p>
    </>
  );
}

/** Where a stronger eyepiece shows nothing new. */
function LimitEquation() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\theta = \max\!\left(1.22\,\frac{\lambda}{D},\; \frac{1'}{|M|}\right)`}
        reads={m("limit")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "M", meaning: s("M") },
          { tex: "1'", meaning: s("minute"), unit: "′" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
      <p>{m("rule")}</p>
      <p>{m("real")}</p>
    </>
  );
}

export function TelescopeModel() {
  const { t } = useTranslation();
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <PowerEquations />
      <FieldEquations />
      <LimitEquation />
      <p>
        {m("eye")} <TextLink href={exhibitEntry("eye").path}>{t("experiments.exhibits.eye.title")}</TextLink>
      </p>
    </>
  );
}

export function TelescopeComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.telescope.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`u' = u - \frac{y}{f}, \qquad y' = y + L\,u'`}
        reads={c("ray")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "mm" },
          { tex: "u", meaning: s("u") },
          { tex: "f", meaning: s("f"), unit: "mm" },
          { tex: "u'", meaning: s("u2") },
          { tex: "y'", meaning: s("y2"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TelescopeTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.telescope.sweet.trick")}</p>
      <p>{t("experiments.telescope.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LimitChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.telescope.chart.caption")}
        </figcaption>
      </figure>
    </>
  );
}
