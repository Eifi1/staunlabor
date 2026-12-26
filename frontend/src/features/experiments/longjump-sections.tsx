/**
 * The text below the play of the long jump: `LongjumpModel`, `LongjumpComputed`, `LongjumpTrick`.
 *
 * Apart from `longjump-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `longjump-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./longjump-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.longjump.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.longjump.${key}`), symbol };
}

const DA = String.raw`d_\mathrm{a}`;
const DF = String.raw`d_\mathrm{f}`;
const DL = String.raw`d_\mathrm{l}`;
const FASTEST = String.raw`v_\mathrm{max}`;
const SLOWEST = String.raw`v_\mathrm{min}`;
const BEND = String.raw`\theta_\mathrm{w}`;

export function LongjumpModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["highjump", "to_highjump"],
    ["discusthrow", "to_discusthrow"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={`d = ${DA} + ${DF} + ${DL}`}
        reads={p("model.sum")}
        symbols={[symbol("d", "d", "m"), symbol(DA, "da", "m"), symbol(DF, "df", "m"), symbol(DL, "dl", "m")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} ${DF} = \frac{v_x}{g}\left(v_y + \sqrt{v_y^2 + 2\,g\,h}\right) \\ v_x = v\cos\theta, \quad v_y = v\sin\theta \end{gathered}`}
        reads={p("model.flight")}
        symbols={[
          symbol(DF, "df", "m"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("v_x", "vx", "m/s"),
          symbol("v_y", "vy", "m/s"),
          symbol("h", "h", "m"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Equation
        tex={String.raw`v(\theta) = ${SLOWEST} + \frac{${FASTEST} - ${SLOWEST}}{1 + (\theta / ${BEND})^{a}}`}
        reads={p("model.speed")}
        symbols={[
          symbol(String.raw`v(\theta)`, "v", "m/s"),
          symbol(FASTEST, "fastest", "m/s"),
          symbol(SLOWEST, "slowest", "m/s"),
          symbol(BEND, "bend", "°"),
          symbol("a", "a"),
        ]}
      />
      <p>{p("model.run")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function LongjumpComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h(\theta) &= H\,e^{-A\,e^{-B\,\theta}} \\ &\quad - \ell\,(0.27 + 0.0038\,\theta) \end{aligned}`}
        reads={p("computed.height")}
        symbols={[
          symbol("h", "h", "m"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol("H", "H", "m"),
          symbol("A,\\,B", "AB"),
          symbol(String.raw`\ell`, "l", "m"),
        ]}
      />
      <p>{p("computed.compared")}</p>
      <p>{p("computed.sure")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function LongjumpTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.given")}</p>
      <p>{p("sweet.legs")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.trade")}</p>
      <p>{p("sweet.speed")}</p>
    </>
  );
}
