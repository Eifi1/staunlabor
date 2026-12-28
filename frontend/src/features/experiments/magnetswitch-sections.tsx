/**
 * The text below the switchable magnet's play: `MagnetswitchModel`, `MagnetswitchComputed`, `MagnetswitchTrick`.
 *
 * Apart from `magnetswitch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `magnetswitch-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { MomentChart, PullChart } from "./magnetswitch-views";
import type { Setup } from "./simulate/magnetswitch";

const THETA = String.raw`\theta`;
const FLUX = String.raw`\Phi_\text{r}`;
const MU0 = String.raw`\mu_0`;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.magnetswitch.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.magnetswitch.${key}`), symbol };
}

export function MagnetswitchModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`U = \frac{\Phi_\text{r}\,(1 + \cos\theta)}{P}`}
        reads={p("model.drop")}
        symbols={[
          symbol("U", "U", "A"),
          symbol(FLUX, "Phi", "Wb"),
          symbol(THETA, "theta", "°"),
          symbol("P", "P", "Wb/A"),
        ]}
      />
      <Equation
        tex={String.raw`B = \frac{\mu_0\,U}{2g}`}
        reads={p("model.field")}
        symbols={[symbol("B", "B", "T"), symbol(MU0, "mu0", "N/A²"), symbol("U", "U", "A"), symbol("g", "g", "m")]}
      />
      <Equation
        tex={String.raw`F = 2 \cdot \frac{B^2 A}{2\mu_0}`}
        reads={p("model.pull")}
        symbols={[symbol("F", "F", "N"), symbol("B", "B", "T"), symbol("A", "A", "m²"), symbol(MU0, "mu0", "N/A²")]}
      />
      <p>{p("model.gap")}</p>
      <Equation
        tex={String.raw`M = U\,\Phi_\text{r}\,\sin\theta`}
        reads={p("model.moment")}
        symbols={[
          symbol("M", "M", "N·m"),
          symbol("U", "U", "A"),
          symbol(FLUX, "Phi", "Wb"),
          symbol(THETA, "theta", "°"),
        ]}
      />
      <p>{p("model.measured")}</p>
    </>
  );
}

export function MagnetswitchComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`P = \frac{\mu\,A_\text{w}}{l}`}
        reads={p("computed.way")}
        symbols={[
          symbol("P", "P1", "Wb/A"),
          symbol(String.raw`\mu`, "mu", "N/A²"),
          symbol(String.raw`A_\text{w}`, "Aw", "m²"),
          symbol("l", "l", "m"),
        ]}
      />
      <p>{p("computed.body")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

function Answer() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <Equation
        tex={String.raw`F = F_0\,\cos^4\frac{\theta}{2}`}
        reads={p("sweet.quarter")}
        symbols={[symbol("F", "F", "N"), symbol("F_0", "F0", "N"), symbol(THETA, "theta", "°")]}
      />
    </>
  );
}

function Work() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.hand")}</p>
      <Equation
        tex={String.raw`W = \frac{2\,\Phi_\text{r}^2}{P}`}
        reads={p("sweet.work")}
        symbols={[symbol("W", "W", "J"), symbol(FLUX, "Phi", "Wb"), symbol("P", "P", "Wb/A")]}
      />
      <p>{p("sweet.books")}</p>
    </>
  );
}

// Kept as they are while the knob turns: set anew with every frame, their formulas would be too.
const ANSWER = <Answer />;
const WORK = <Work />;

/** Where the flux goes, the pull over the angle, and who pays for the switching. */
export function MagnetswitchTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "domains" | "stack" | "gaussgun") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      {ANSWER}
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PullChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.pull_caption")}</figcaption>
        </figure>
      )}
      {WORK}
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <MomentChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.moment_caption")}</figcaption>
        </figure>
      )}
      <p>
        {p("sweet.links")} {link("domains")}, {link("stack")}, {link("gaussgun")}
      </p>
    </>
  );
}
