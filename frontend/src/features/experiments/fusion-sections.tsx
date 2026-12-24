/**
 * The text below the play on why the Sun does not go out: `FusionModel`, `FusionComputed`,
 * `FusionTrick`.
 *
 * Apart from `fusion-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `fusion-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { HeatChart } from "./fusion-views";
import type { Core } from "./simulate/fusion";

/** The page's words and its symbols, spelt once for every equation. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fusion.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.fusion.${key}`), symbol };
}

/** A sentence that ends in another exhibit's name, a link to it. */
function LinkLine({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** The hill, the way through it, and the energy where the two meet. */
function HillEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`V = \frac{\alpha\,\hbar c}{r}`}
        reads={p("model.hill")}
        symbols={[
          symbol("V", "V", "keV"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol(String.raw`\hbar c`, "hbarc", "keV·fm"),
          symbol("r", "r", "fm"),
        ]}
      />
      <p>{p("model.hill_numbers")}</p>
      <Equation
        tex={String.raw`P = e^{-\sqrt{E_G/E}}\,, \qquad E_G = 2\,\mu c^2\,(\pi\alpha)^2`}
        reads={p("model.tunnel")}
        symbols={[
          symbol("P", "P"),
          symbol("E", "E", "keV"),
          symbol("E_G", "EG", "keV"),
          symbol(String.raw`\mu c^2`, "muc2", "keV"),
          symbol(String.raw`\alpha`, "alpha"),
        ]}
      />
      <LinkLine text={p("model.tunnel_link")} to="tunnel" />
      <Equation
        tex={String.raw`E_0 = \left(E_G \left(\tfrac{1}{2}\,kT\right)^2\right)^{1/3}`}
        reads={p("model.peak")}
        symbols={[symbol("E_0", "E0", "keV"), symbol("E_G", "EG", "keV"), symbol("kT", "kT", "keV")]}
      />
      <p>{p("model.peak_numbers")}</p>
    </>
  );
}

/** The heat of a cubic metre and a proton's wait. */
function HeatEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.weak")}</p>
      <Equation
        tex={String.raw`p = \tfrac{1}{2}\,n^2\,\langle\sigma v\rangle\,Q`}
        reads={p("model.power")}
        symbols={[
          symbol("p", "p", "W/m³"),
          symbol("n", "n", "1/m³"),
          symbol(String.raw`\langle\sigma v\rangle`, "sv", "m³/s"),
          symbol("Q", "Q", "J"),
        ]}
      />
      <p>{p("model.power_numbers")}</p>
      <Equation
        tex={String.raw`\tau = \frac{1}{n\,\langle\sigma v\rangle}`}
        reads={p("model.wait")}
        symbols={[
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("n", "n", "1/m³"),
          symbol(String.raw`\langle\sigma v\rangle`, "sv", "m³/s"),
        ]}
      />
      <p>{p("model.wait_numbers")}</p>
    </>
  );
}

export function FusionModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <HillEquations />
      <HeatEquations />
      <LinkLine text={p("model.binding")} to="binding" />
    </>
  );
}

export function FusionComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\langle\sigma v\rangle = \sqrt{\frac{8}{\pi\mu\,(kT)^3}} \int_0^\infty S(E)\; e^{-E/kT\,-\,\sqrt{E_G/E}}\;dE`}
        reads={p("computed.average")}
        symbols={[
          symbol(String.raw`\langle\sigma v\rangle`, "sv", "m³/s"),
          symbol(String.raw`\mu`, "mu", "kg"),
          symbol("kT", "kT", "J"),
          symbol("S(E)", "S", "J·m²"),
          symbol("E", "E", "J"),
          symbol("E_G", "EG", "J"),
        ]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
      <p>{p("computed.pairs")}</p>
    </>
  );
}

export function FusionTrick({ core }: { core: Core | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.cold")}</p>
      <p>{p("sweet.lucky")}</p>
      {core && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HeatChart core={core} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.valve")}</p>
    </>
  );
}
