/**
 * The text below the copier's play: `CopierModel`, `CopierComputed`, `CopierTrick`.
 *
 * Apart from `copier-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `copier-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { TrickView } from "./copier-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { grain } from "./simulate/copier";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.copier.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string, o?: Record<string, string>) => t(`experiments.copier.${key}`, o), symbol };
}

/** A sentence that leads to another exhibit. */
function Leads({ words, to }: { words: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

/** How the light takes the charge away. */
function LightEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}V}{\mathrm{d}X} = -k\,d\left(\frac{V}{d}\right)^{n}, \qquad n = 0.4`}
        reads={p("model.light")}
        symbols={[
          symbol("V", "V", "V"),
          symbol("X", "X", "mJ/m²"),
          symbol("d", "d", "µm"),
          symbol("n", "n"),
          symbol("k", "k", "(V/µm)^0.6·m²/mJ"),
        ]}
      />
      <p>{p("model.measured")}</p>
    </>
  );
}

/** How much dust the charge takes, and how black that is. */
function DustEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`V - U = q\,m\left(\frac{h}{2\,\varepsilon_0\varepsilon_t} + \frac{d}{\varepsilon_0\varepsilon_d}\right)`}
        reads={p("model.dust")}
        symbols={[
          symbol("U", "U", "V"),
          symbol("q", "q", "C/kg"),
          symbol("m", "m", "kg/m²"),
          symbol("h", "h", "m"),
          symbol(String.raw`\varepsilon_0`, "eps0", "F/m"),
          symbol(String.raw`\varepsilon_t`, "epst"),
          symbol(String.raw`\varepsilon_d`, "epsd"),
        ]}
      />
      <p>{p("model.full")}</p>
      <Equation
        tex={String.raw`B = 1 - e^{-N\,\pi r^2}`}
        reads={p("model.black")}
        symbols={[symbol("B", "B"), symbol("N", "N", "1/m²"), symbol("r", "r", "m")]}
      />
    </>
  );
}

/** What holds a grain on the drum. */
function GrainEquation() {
  const { p, symbol } = useWords();
  const locale = useLocale();
  const { pull_n, weight_n } = grain();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <>
      <Equation
        tex={String.raw`F = \frac{Q^2}{4\pi\varepsilon_0\,(2r)^2}`}
        reads={p("model.pull")}
        symbols={[
          symbol("F", "F", "N"),
          symbol("Q", "Q", "C"),
          symbol("r", "r", "m"),
          symbol(String.raw`\varepsilon_0`, "eps0", "F/m"),
        ]}
      />
      <p>{p("model.weight", { pull: n(pull_n * 1e9, 1), weight: n(weight_n * 1e9, 3) })}</p>
    </>
  );
}

export function CopierModel() {
  const { p } = useWords();
  return (
    <>
      <LightEquations />
      <DustEquations />
      <GrainEquation />
      <Leads words={p("model.photoeffect")} to="photoeffect" />
      <Leads words={p("model.dance")} to="dance" />
    </>
  );
}

export function CopierComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.start")}</p>
      <Equation
        tex={String.raw`V(X) = V_0\left(1 - \frac{X}{X_0}\right)^{1/(1-n)}`}
        reads={p("computed.solved")}
        symbols={[symbol("V_0", "V0", "V"), symbol("X", "X", "mJ/m²"), symbol("X_0", "X0", "mJ/m²"), symbol("n", "n")]}
      />
      <p>{p("computed.toner")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CopierTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.greys")}</p>
      <p>{p("sweet.first")}</p>
      <Leads words={p("sweet.kelvin")} to="kelvin" />
    </>
  );
}
