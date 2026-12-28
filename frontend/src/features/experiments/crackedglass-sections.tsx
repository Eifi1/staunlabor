/**
 * The text below the play of the glass that hot water cracks: `CrackedglassModel`, `CrackedglassComputed`, `CrackedglassTrick`.
 *
 * Apart from `crackedglass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `crackedglass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

const DELTA_T = String.raw`\Delta T`;
const BIOT = String.raw`\mathrm{Bi}`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.crackedglass.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.crackedglass.${key}`), symbol };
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

export function CrackedglassModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.lag")}</p>
      <p>{p("model.held")}</p>
      <Equation
        tex={String.raw`\sigma = \frac{E\,\alpha}{1 - \nu}\,(\bar{T} - T)`}
        reads={p("model.stress")}
        symbols={[
          symbol(String.raw`\sigma`, "s", "MPa"),
          symbol("E", "E", "MPa"),
          symbol(String.raw`\alpha`, "alpha", "1/K"),
          symbol(String.raw`\nu`, "nu"),
          symbol(String.raw`\bar{T}`, "mean", "°C"),
          symbol("T", "T", "°C"),
        ]}
      />
      <p>{p("model.thick")}</p>
      <Equation
        tex={String.raw`\mathrm{Bi} = \frac{h\,H}{k}`}
        reads={p("model.biot")}
        symbols={[symbol(BIOT, "Bi"), symbol("h", "h", "W/(m²·K)"), symbol("H", "H", "m"), symbol("k", "k", "W/(m·K)")]}
      />
      <p>{p("model.kinds")}</p>
      <p>{p("model.cold")}</p>
      <Linked text={p("model.link_tear")} exhibit="glasstear" />
    </>
  );
}

export function CrackedglassComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.wall")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{T - T_W}{T_0 - T_W} = \sum_n C_n \cos\!\left(\beta_n \frac{x}{H}\right) \\ {} \cdot e^{-\beta_n^2 \kappa t/H^2} \\ \beta_n \tan \beta_n = \mathrm{Bi} \\ C_n = \frac{2 \sin \beta_n}{\beta_n + \sin \beta_n \cos \beta_n} \end{gathered}`}
        reads={p("computed.series")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("T_W", "TW", "°C"),
          symbol("T_0", "T0", "°C"),
          symbol(String.raw`\beta_n`, "beta"),
          symbol("C_n", "Cn"),
          symbol("x", "x", "m"),
          symbol("H", "H", "m"),
          symbol(String.raw`\kappa`, "kappa", "m²/s"),
          symbol("t", "t", "s"),
          symbol(BIOT, "Bi"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sigma_{\text{max}} \approx \frac{0.3085}{1 + 2/\mathrm{Bi}} \cdot \sigma_0 \\ \sigma_0 = \frac{E\,\alpha}{1 - \nu}\,\Delta T \end{gathered}`}
        reads={p("computed.formula")}
        symbols={[
          symbol(String.raw`\sigma_{\text{max}}`, "smax", "MPa"),
          symbol(String.raw`\sigma_0`, "s0", "MPa"),
          symbol(BIOT, "Bi"),
          symbol("E", "E", "MPa"),
          symbol(String.raw`\alpha`, "alpha", "1/K"),
          symbol(String.raw`\nu`, "nu"),
          symbol(DELTA_T, "dT", "K"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CrackedglassTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.sooner")}</p>
      <p>{p("sweet.spoon")}</p>
      <p>{p("sweet.splash")}</p>
      <p>{p("sweet.warm")}</p>
      <Linked text={p("sweet.link_steam")} exhibit="steamburn" />
    </>
  );
}
