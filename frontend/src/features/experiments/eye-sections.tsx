/**
 * The text below seeing sharply's play: `EyeModel`, `EyeComputed`, `EyeTrick`.
 *
 * Apart from `eye-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `eye-views.tsx` the
 * drawings and `eye-charts.tsx` the charts.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CompanyView } from "./eye-charts";
import type { Eye } from "./simulate/eye";

/** The light's vergence, the eye's power and what a wrong length leaves over. */
function EyeballEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.eye.model.${key}`);
  const s = (key: string) => t(`experiments.eye.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`V = -\frac{1}{d}`}
        reads={m("vergence")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "dpt" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`L_0 = \frac{n}{P} = \frac{4/3}{60\ \text{dpt}} = 22.22\ \text{mm}`}
        reads={m("reduced")}
        symbols={[
          { tex: "L_0", meaning: s("L0"), unit: "m" },
          { tex: "n", meaning: s("n") },
          { tex: "P", meaning: s("P"), unit: "dpt" },
        ]}
      />
      <Equation
        tex={String.raw`K = \frac{n}{L_0 + x} - P = -P\,\frac{x}{L_0 + x}`}
        reads={m("length")}
        symbols={[
          { tex: "K", meaning: s("K"), unit: "dpt" },
          { tex: "x", meaning: s("x"), unit: "m" },
        ]}
      />
      <p>{m("length_numbers")}</p>
    </>
  );
}

/** What the lens adds, how far that reaches, and the blur where it does not. */
function LensEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.eye.model.${key}`);
  const s = (key: string) => t(`experiments.eye.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`A = K + \frac{1}{d}, \qquad 0 \le A \le A_{\max} = 18.5 - 0.3\,a`}
        reads={m("lens")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "dpt" },
          { tex: String.raw`A_{\max}`, meaning: s("Amax"), unit: "dpt" },
          { tex: "a", meaning: s("a") },
        ]}
      />
      <p>{m("lens_numbers")}</p>
      <Equation
        tex={String.raw`d_F = \frac{1}{-K}, \qquad d_N = \frac{1}{A_{\max} - K}`}
        reads={m("reach")}
        symbols={[
          { tex: "d_F", meaning: s("dF"), unit: "m" },
          { tex: "d_N", meaning: s("dN"), unit: "m" },
        ]}
      />
      <p>{m("reach_numbers")}</p>
      <Equation
        tex={String.raw`\beta = p\,|\Delta D|, \qquad b = \beta\,\frac{L_0 + x}{n}`}
        reads={m("blur")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "rad" },
          { tex: "p", meaning: s("p"), unit: "m" },
          { tex: String.raw`\Delta D`, meaning: s("dD"), unit: "dpt" },
          { tex: "b", meaning: s("b"), unit: "m" },
        ]}
      />
      <p>{m("blur_numbers")}</p>
    </>
  );
}

export function EyeModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.eye.model.intro")}</p>
      <EyeballEquations />
      <LensEquations />
      <p>{t("experiments.eye.model.shape")}</p>
    </>
  );
}

export function EyeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.eye.computed.${key}`);
  const s = (key: string) => t(`experiments.eye.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`V = \frac{W}{1 - t\,W}, \qquad W = F - \frac{1}{d - t}`}
        reads={c("glass")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "dpt" },
          { tex: "W", meaning: s("W"), unit: "dpt" },
          { tex: "F", meaning: s("F"), unit: "dpt" },
          { tex: "t", meaning: s("t"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`F = \frac{K}{1 + t\,K}`}
        reads={c("fitted")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "dpt" },
          { tex: "K", meaning: s("K"), unit: "dpt" },
        ]}
      />
      <p>{c("fitted_numbers")}</p>
      <Equation
        tex={String.raw`S = \frac{1}{1 + \Delta D^2}`}
        reads={c("acuity")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: String.raw`\Delta D`, meaning: s("dD"), unit: "dpt" },
        ]}
      />
      <p>{c("acuity_numbers")}</p>
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EyeTrick({ eye }: { eye: Eye | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.eye.sweet.window")}</p>
      {eye && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CompanyView eye={eye} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.eye.company.caption")}
          </figcaption>
        </figure>
      )}
      <p>{t("experiments.eye.sweet.glass")}</p>
    </>
  );
}
