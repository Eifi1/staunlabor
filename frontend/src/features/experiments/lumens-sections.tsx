/**
 * The text below the lamps' play: `LumensModel`, `LumensComputed`, `LumensTrick`.
 *
 * Apart from `lumens-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `lumens-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { BestChart } from "./lumens-views";
import type { Lamp } from "./simulate/lumens";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.lumens.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.lumens.${key}`), symbol };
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

/** What a lumen is, and the wire's hill of radiation. */
function WireEquations() {
  const { p, symbol } = useWords();
  const wave = symbol(String.raw`\lambda`, "lambda", "m");
  return (
    <>
      <Equation
        tex={String.raw`\eta = \frac{K_m}{P}\int V(\lambda)\,P_\lambda\,\mathrm{d}\lambda`}
        reads={p("model.eye")}
        symbols={[
          symbol(String.raw`\eta`, "eta", "lm/W"),
          symbol("K_m", "Km", "lm/W"),
          symbol("P", "P", "W"),
          symbol(String.raw`V(\lambda)`, "V"),
          symbol(String.raw`P_\lambda`, "Pl", "W/m"),
          wave,
        ]}
      />
      <p>{p("model.eye_numbers")}</p>
      <Equation
        tex={String.raw`\frac{P_\lambda}{P} = \frac{2\pi h c^2}{\sigma T^4\,\lambda^5}\cdot\frac{1}{e^{hc/(\lambda k T)} - 1}`}
        reads={p("model.planck")}
        symbols={[
          symbol(String.raw`P_\lambda`, "Pl", "W/m"),
          symbol("P", "P", "W"),
          symbol("T", "T", "K"),
          wave,
          symbol("h", "h", "J·s"),
          symbol("c", "c", "m/s"),
          symbol("k", "k", "J/K"),
          symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)"),
          symbol("e", "e"),
        ]}
      />
      <p>{p("model.planck_numbers")}</p>
    </>
  );
}

/** The diode's two factors, and the power a given brightness takes. */
function DiodeEquations() {
  const { p, symbol } = useWords();
  const eta = symbol(String.raw`\eta`, "eta", "lm/W");
  return (
    <>
      <Equation
        tex={String.raw`\eta = s\cdot\eta_S`}
        reads={p("model.diode")}
        symbols={[eta, symbol("s", "s"), symbol(String.raw`\eta_S`, "etaS", "lm/W")]}
      />
      <p>{p("model.diode_numbers")}</p>
      <Equation
        tex={String.raw`P = \frac{\Phi}{\eta}`}
        reads={p("model.need")}
        symbols={[symbol("P", "P", "W"), symbol(String.raw`\Phi`, "Phi", "lm"), eta]}
      />
      <p>{p("model.need_numbers")}</p>
    </>
  );
}

export function LumensModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <WireEquations />
      <DiodeEquations />
      <p>{p("model.real")}</p>
      <Linked text={p("model.link_glow")} exhibit="glow" />
      <Linked text={p("model.link_led")} exhibit="led" />
    </>
  );
}

export function LumensComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\eta \approx \frac{K_m}{P}\sum_{i=1}^{81} V(\lambda_i)\,P_\lambda(\lambda_i)\,\Delta\lambda`}
        reads={p("computed.sum")}
        symbols={[
          symbol(String.raw`\eta`, "eta", "lm/W"),
          symbol("K_m", "Km", "lm/W"),
          symbol("P", "P", "W"),
          symbol("V", "V"),
          symbol(String.raw`P_\lambda`, "Pl", "W/m"),
          symbol(String.raw`\lambda_i`, "li", "m"),
          symbol(String.raw`\Delta\lambda`, "step", "m"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LumensTrick({ lamp }: { lamp: Lamp | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.tail")}</p>
      {lamp && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BestChart lamp={lamp} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.hotter")}</p>
      <p>{p("sweet.diode")}</p>
      <p>{p("sweet.white")}</p>
      <Linked text={p("sweet.link_tubelight")} exhibit="tubelight" />
    </>
  );
}
