/**
 * The text below the play of the hob that stays cold: `InductionhobModel`, `InductionhobComputed`,
 * `InductionhobTrick`.
 *
 * Apart from `inductionhob-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `inductionhob-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./inductionhob-views";
import { figures, type Setup } from "./simulate/inductionhob";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.inductionhob.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.inductionhob.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function InductionhobModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Linked text={p("model.second_coil")} exhibit="transformer" />
      <Equation
        tex={String.raw`\delta = \sqrt{\frac{2\rho}{\omega\,\mu_0\,\mu_r}}, \qquad \omega = 2\pi f`}
        reads={p("model.skin")}
        symbols={[
          symbol(String.raw`\delta`, "delta", "m"),
          symbol(String.raw`\rho`, "rho", "Ω·m"),
          symbol(String.raw`\mu_r`, "mur"),
          symbol(String.raw`\mu_0`, "mu0", "T·m/A"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("f", "f", "Hz"),
        ]}
      />
      <p>{p("model.skin_numbers")}</p>
      <Equation
        tex={String.raw`R_s \approx \begin{cases} \rho/\delta & d \gg \delta \\ \rho/d & d \ll \delta \end{cases}`}
        reads={p("model.sheet")}
        symbols={[symbol("R_s", "Rs", "Ω"), symbol("d", "d", "m")]}
      />
      <p>{p("model.sheet_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} P &= I^2\,R_{\mathrm{pan}} \\[4pt] \eta &= \frac{R_{\mathrm{pan}}}{R_{\mathrm{pan}} + R_{\mathrm{coil}}} \end{aligned}`}
        reads={p("model.heat")}
        symbols={[
          symbol("P", "P", "W"),
          symbol("I", "I", "A"),
          symbol(String.raw`R_{\mathrm{pan}}`, "Rpan", "Ω"),
          symbol(String.raw`R_{\mathrm{coil}}`, "Rcoil", "Ω"),
          symbol(String.raw`\eta`, "eta"),
        ]}
      />
      <p>{p("model.heat_numbers")}</p>
      <Linked text={p("model.others")} exhibit="plates" />
      <p>{p("model.kitchen")}</p>
    </>
  );
}

export function InductionhobComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} &R_{\mathrm{pan}} = \mathrm{Re}\; j\omega\mu_0\pi \\ &\quad \cdot \int_0^\infty \varphi\, e^{-2\beta z}\, S^2\, \mathrm{d}\beta \\ &S = \sum_i a_i\,J_1(a_i\beta) \end{aligned}`}
        reads={p("computed.integral")}
        symbols={[
          symbol("z", "z", "m"),
          symbol("a_i", "ai", "m"),
          symbol(String.raw`\beta`, "beta", "1/m"),
          symbol("J_1", "J1"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("j", "j"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \varphi &= \varphi_1\,\frac{1 - e^{-2\kappa d}}{1 - \varphi_1^2\,e^{-2\kappa d}} \\[8pt] \varphi_1 &= \frac{\beta\mu_r - \kappa}{\beta\mu_r + \kappa} \\[6pt] \kappa &= \sqrt{\beta^2 + j\omega\mu_0\mu_r/\rho} \end{aligned}`}
        reads={p("computed.layer")}
        symbols={[symbol(String.raw`\varphi_1`, "phi1"), symbol(String.raw`\kappa`, "kappa", "1/m")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} R_s &= \mathrm{Re}\,\big[\rho\,\gamma \coth(\gamma d)\big] \\[4pt] \frac{|J(x)|}{|J(0)|} &= \left|\frac{\cosh \gamma(d - x)}{\cosh \gamma d}\right| \\[8pt] \gamma &= \frac{1 + j}{\delta} \end{aligned}`}
        reads={p("computed.between")}
        symbols={[
          symbol(String.raw`\gamma`, "gamma", "1/m"),
          symbol("x", "x", "m"),
          symbol("J", "J", "A/m²"),
          symbol("R_s", "Rs", "Ω"),
        ]}
      />
      <p>{p("computed.chosen")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function InductionhobTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const shown = setup && figures(setup);
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.foil")}</p>
      {setup && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TrickView setup={setup} coilOhm={shown.coil_w / shown.coil_a ** 2} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.steel")}</p>
    </>
  );
}
