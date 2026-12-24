/**
 * The text below the play of the bang that flies along: `BoomModel`, `BoomComputed`, `BoomTrick`.
 *
 * Apart from `boom-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `boom-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CirclesView } from "./boom-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.boom.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.boom.${key}`), symbol };
}

/** The cone, and the speed of sound that opens and closes it. */
function ConeEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\sin\mu = \frac{c}{v} = \frac{1}{M}`}
        reads={p("model.cone")}
        symbols={[
          symbol(String.raw`\mu`, "mu", "°"),
          symbol("c", "c", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("M", "M"),
        ]}
      />
      <p>{p("model.air_intro")}</p>
      <Equation
        tex={String.raw`c(z) = \sqrt{\gamma R\,T(z)}, \qquad T(z) = 288.15\ \text{K} - 6.5\ \tfrac{\text{K}}{\text{km}}\; z \quad (z \le 11\ \text{km})`}
        reads={p("model.air")}
        symbols={[
          symbol("c(z)", "cz", "m/s"),
          symbol(String.raw`\gamma`, "gamma"),
          symbol("R", "R", "J/(kg·K)"),
          symbol("T(z)", "T", "K"),
          symbol("z", "z", "km"),
        ]}
      />
      <p>{p("model.air_numbers")}</p>
    </>
  );
}

/** When the bang comes, whether it comes down at all, and how far to either side. */
function GroundEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`t = \int_0^H \sqrt{\frac{1}{c(z)^2} - \frac{1}{v^2}}\;\mathrm{d}z`}
        reads={p("model.delay")}
        symbols={[
          symbol("t", "t", "s"),
          symbol("H", "H", "m"),
          symbol("c(z)", "cz", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("z", "z", "m"),
        ]}
      />
      <p>{p("model.delay_numbers")}</p>
      <Equation
        tex={String.raw`M_c = \frac{c(0)}{c(H)}`}
        reads={p("model.cutoff")}
        symbols={[symbol("M_c", "Mc"), symbol("c(0)", "c0", "m/s"), symbol("c(H)", "cH", "m/s")]}
      />
      <p>{p("model.cutoff_numbers")}</p>
      <Equation
        tex={String.raw`W = 2q \int_0^H \frac{\mathrm{d}z}{\sqrt{\dfrac{1}{c(z)^2} - \dfrac{1}{c(0)^2}}}, \qquad q^2 = \frac{1}{c(0)^2} - \frac{1}{v^2}`}
        reads={p("model.carpet")}
        symbols={[
          symbol("W", "W", "m"),
          symbol("q", "q", "s/m"),
          symbol("c(0)", "c0", "m/s"),
          symbol("c(z)", "cz", "m/s"),
          symbol("v", "v", "m/s"),
          symbol("H", "H", "m"),
          symbol("z", "z", "m"),
        ]}
      />
      <p>{p("model.carpet_numbers")}</p>
    </>
  );
}

export function BoomModel() {
  const { t, p } = useWords();
  return (
    <>
      <ConeEquations />
      <GroundEquations />
      <p>{p("model.real")}</p>
      <p>
        {p("model.doppler")}{" "}
        <TextLink href={exhibitEntry("doppler").path}>{t("experiments.exhibits.doppler.title")}</TextLink>
      </p>
    </>
  );
}

export function BoomComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\int \sqrt{\frac{a}{T} - B}\;\mathrm{d}T = \frac{a}{\sqrt{B}}\,(\theta + \sin\theta\cos\theta), \qquad \sin^2\theta = \frac{B\,T}{a}`}
        reads={p("computed.closed")}
        symbols={[
          symbol("a", "a", "K·s²/m²"),
          symbol("T", "T", "K"),
          symbol("B", "B", "s²/m²"),
          symbol(String.raw`\theta`, "theta", "rad"),
        ]}
      />
      <p>{p("computed.checked")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BoomTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CirclesView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.cold")}</p>
      <p>{p("sweet.whip")}</p>
    </>
  );
}
