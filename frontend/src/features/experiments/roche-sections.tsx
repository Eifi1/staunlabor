/**
 * The text below the play of the moon too close to its planet: `RocheModel`,
 * `RocheComputed`, `RocheTrick`.
 *
 * Apart from `roche-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `roche-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ShapeChart } from "./roche-views";

/** The tide against the moon's own pull, and the distance where they are equal. */
function LimitEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.roche.model.${key}`);
  const s = (key: string) => t(`experiments.roche.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`a_{\mathrm{out}} = \frac{3\,G M}{d^3}\,x, \qquad a_{\mathrm{in}} = \frac{4\pi}{3}\,G\,\rho_m\,x`}
        reads={m("pulls")}
        symbols={[
          { tex: String.raw`a_{\mathrm{out}}`, meaning: s("out"), unit: "m/s²" },
          { tex: String.raw`a_{\mathrm{in}}`, meaning: s("in"), unit: "m/s²" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\rho_m`, meaning: s("rhom"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`d = k\,R\left(\frac{\rho_M}{\rho_m}\right)^{1/3}, \qquad k = \sqrt[3]{2},\ \sqrt[3]{3},\ 2.455`}
        reads={m("limit")}
        symbols={[
          { tex: "d", meaning: s("dlimit"), unit: "m" },
          { tex: "k", meaning: s("k") },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\rho_M`, meaning: s("rhoM"), unit: "kg/m³" },
          { tex: String.raw`\rho_m`, meaning: s("rhom"), unit: "kg/m³" },
        ]}
      />
      <p>{m("limit_numbers")}</p>
    </>
  );
}

/** What a firm moon's material has to bear. */
function StrengthEquation() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.roche.model.${key}`);
  const s = (key: string) => t(`experiments.roche.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\sigma = \frac{\rho_m r^2}{4}\left(\frac{3\,G M}{d^3} - \frac{4\pi}{3}\,G\,\rho_m\right)`}
        reads={m("strength")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "Pa" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\rho_m`, meaning: s("rhom"), unit: "kg/m³" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
        ]}
      />
      <p>{m("strength_numbers")}</p>
    </>
  );
}

export function RocheModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.roche.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <LimitEquations />
      <StrengthEquation />
      <p>{m("rings")}</p>
      <p>{m("origin")}</p>
      <p>
        {m("tides")} <TextLink href={exhibitEntry("tides").path}>{t("experiments.exhibits.tides.title")}</TextLink>
      </p>
    </>
  );
}

export function RocheComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.roche.computed.${key}`);
  const s = (key: string) => t(`experiments.roche.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`a_1^2\,(2A_1 - 3\mu) = 2\,a_2^2 A_2 = a_3^2\,(2A_3 + \mu), \qquad \mu = \frac{G M}{\pi G \rho_m\,d^3}`}
        reads={c("shape")}
        symbols={[
          { tex: "a_1, a_2, a_3", meaning: s("axes"), unit: "m" },
          { tex: "A_1, A_2, A_3", meaning: s("index") },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\rho_m`, meaning: s("rhom"), unit: "kg/m³" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`x = x_0\,(4 - 3\cos nt), \qquad y = y_0 + 6\,x_0\,(\sin nt - nt)`}
        reads={c("flight")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: "x_0, y_0", meaning: s("xy0"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`N = \frac{d}{12\,a_1}`}
        reads={c("close")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "a_1", meaning: s("a1"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function RocheTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.roche.sweet.trick")}</p>
      <p>{t("experiments.roche.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShapeChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.roche.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
