/**
 * The text below the rocket equation page's play: `RocketequationModel`, `RocketequationComputed`, `RocketequationTrick`.
 *
 * Apart from `rocketequation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `rocketequation-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PlanetChart } from "./rocketequation-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rocketequation.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.rocketequation.${key}`), symbol };
}

export function RocketequationModel() {
  const { p, symbol } = useWords();
  const [speed, exhaust] = [symbol("v", "v", "km/s"), symbol("u", "u", "km/s")];
  const masses = [symbol("m_0", "m0", "t"), symbol("m_1", "m1", "t")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m\,\mathrm{d}v = -u\,\mathrm{d}m`}
        reads={p("model.push")}
        symbols={[
          symbol("m", "m", "t"),
          symbol(String.raw`\mathrm{d}v`, "dv", "km/s"),
          exhaust,
          symbol(String.raw`\mathrm{d}m`, "dm", "t"),
        ]}
      />
      <Equation
        tex={String.raw`v = u\,\ln\frac{m_0}{m_1}`}
        reads={p("model.equation")}
        symbols={[speed, exhaust, ...masses]}
      />
      <Equation tex={String.raw`m_0 = m_1\,e^{v/u}`} reads={p("model.power")} symbols={[...masses, speed, exhaust]} />
      <p>{p("model.energy")}</p>
      <Equation
        tex={String.raw`q = \tfrac{1}{2}\,u^2`}
        reads={p("model.jet")}
        symbols={[symbol("q", "q", "MJ/kg"), exhaust]}
      />
      <p>{p("model.history")}</p>
    </>
  );
}

export function RocketequationComputed() {
  const { p, symbol } = useWords();
  const [speed, exhaust, share] = [
    symbol("v", "v", "km/s"),
    symbol("u", "u", "km/s"),
    symbol(String.raw`\varphi`, "phi"),
  ];
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\varphi = 1 - e^{-v/u}`}
        reads={p("computed.share")}
        symbols={[share, speed, exhaust]}
      />
      <Equation
        tex={String.raw`v_s = -u\,\ln(1 - \varphi\,s)`}
        reads={p("computed.burn")}
        symbols={[symbol("v_s", "vs", "km/s"), exhaust, share, symbol("s", "s")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, how large a world one could still leave, and what real rockets do about it. */
export function RocketequationTrick({ exhaust }: { exhaust: number | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "staging" | "jumpoff" | "rocket") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.real")}</p>
      <p>{p("sweet.planet")}</p>
      {exhaust !== null && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlanetChart exhaust={exhaust} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <Equation
        tex={String.raw`\frac{R}{R_\text{E}} = \frac{u}{v_\text{E}}\,\ln\frac{m_0}{m_1}`}
        reads={p("sweet.widest")}
        symbols={[
          symbol("R", "R", "km"),
          symbol(String.raw`R_\text{E}`, "RE", "km"),
          symbol("u", "u", "km/s"),
          symbol(String.raw`v_\text{E}`, "vE", "km/s"),
          symbol("m_0", "m0", "t"),
          symbol("m_1", "m1", "t"),
        ]}
      />
      <p>{p("sweet.others")}</p>
      <p>
        {p("sweet.links")} {link("staging")}, {link("jumpoff")}, {link("rocket")}
      </p>
    </>
  );
}
