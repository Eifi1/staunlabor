/**
 * The text below the play of the heap that gets no steeper: `SandpileModel` (the slope dry and
 * wet, and the grid), `SandpileComputed` (the mean slide and the fitted line) and
 * `SandpileTrick`.
 *
 * Apart from `sandpile-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `sandpile-views.tsx` and `sandpile-grid-views.tsx`
 * the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./sandpile-views";

/** Dry sand: what holds on a slope, and the cone it makes. */
function DryEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sandpile.model.${key}`);
  const s = (key: string) => t(`experiments.sandpile.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m g \sin\theta \le \mu\, m g \cos\theta \ \Rightarrow\ \tan\theta \le \mu = \tan\varphi`}
        reads={m("friction")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("friction_numbers")}</p>
      <Equation
        tex={String.raw`w = \frac{2h}{\tan\varphi}, \qquad V = \frac{\pi h^3}{3\tan^2\varphi}`}
        reads={m("cone")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: "V", meaning: s("V"), unit: "m³" },
        ]}
      />
      <p>{m("cone_numbers")}</p>
    </>
  );
}

/** Wet sand: a grip that does not grow with the heap. */
function WetEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sandpile.model.${key}`);
  const s = (key: string) => t(`experiments.sandpile.symbols.${key}`);
  return (
    <>
      <p>{m("wet_intro")}</p>
      <Equation
        tex={String.raw`\tan\theta = \mu + \kappa\,(1 + \tan^2\theta), \qquad \kappa = \frac{c}{\rho g h}`}
        reads={m("wet")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\mu`, meaning: s("mu") },
          { tex: String.raw`\kappa`, meaning: s("kappa") },
          { tex: "c", meaning: s("c"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`h_\mathrm{w} = \frac{2c\cos\varphi}{(1 - \sin\varphi)\,\rho g}`}
        reads={m("wall")}
        symbols={[
          { tex: String.raw`h_\mathrm{w}`, meaning: s("hw"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "Pa" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <p>{m("wet_numbers")}</p>
    </>
  );
}

/** The grid of cells: its one rule, what comes of it, and how real sand differs. */
function GridEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.sandpile.model.${key}`);
  const s = (key: string) => t(`experiments.sandpile.symbols.${key}`);
  return (
    <>
      <p>{m("grid_intro")}</p>
      <Equation
        tex={String.raw`z_i \ge 4:\quad z_i \to z_i - 4, \qquad z_j \to z_j + 1`}
        reads={m("rule")}
        symbols={[
          { tex: "z_i", meaning: s("zi") },
          { tex: "z_j", meaning: s("zj") },
        ]}
      />
      <p>{m("grid_numbers")}</p>
      <p>{m("real")}</p>
      <p>
        {m("others")}{" "}
        <TextLink href={exhibitEntry("avalanche").path}>{t("experiments.exhibits.avalanche.title")}</TextLink>
      </p>
    </>
  );
}

export function SandpileModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.sandpile.model.intro")}</p>
      <DryEquations />
      <WetEquations />
      <GridEquations />
    </>
  );
}

export function SandpileComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.sandpile.computed.${key}`);
  const s = (key: string) => t(`experiments.sandpile.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\langle s\rangle = \frac{1}{N^2}\sum_{i,j}\left(\Delta^{-1}\right)_{ij}`}
        reads={c("mean")}
        symbols={[
          { tex: String.raw`\langle s\rangle`, meaning: s("smean") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\Delta`, meaning: s("Delta") },
          { tex: "i, j", meaning: s("ij") },
        ]}
      />
      <Equation
        tex={String.raw`p(s) = a\,s^{-\tau}`}
        reads={c("fit")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "p", meaning: s("p") },
          { tex: "a", meaning: s("a") },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <p>{c("fit_numbers")}</p>
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SandpileTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.sandpile.sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.sandpile.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.sandpile.sweet.grid")}</p>
    </>
  );
}
