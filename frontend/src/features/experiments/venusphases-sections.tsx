/**
 * The text below the play of Venus as a crescent: `VenusphasesModel`, `VenusphasesComputed`, `VenusphasesTrick`.
 *
 * Apart from `venusphases-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `venusphases-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AreaChart } from "./venusphases-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.venusphases.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.venusphases.${key}`), symbol };
}

export function VenusphasesModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\delta = \frac{2R}{d}`}
        reads={p("model.disc")}
        symbols={[symbol(String.raw`\delta`, "delta", "″"), symbol("R", "R", "km"), symbol("d", "dkm", "km")]}
      />
      <Equation
        tex={String.raw`k = \frac{1 + \cos i}{2}`}
        reads={p("model.lit")}
        symbols={[symbol("k", "k"), symbol("i", "i", "°")]}
      />
      <p>{p("model.thales")}</p>
      <p>{p("model.old")}</p>
      <p>{p("model.same")}</p>
    </>
  );
}

export function VenusphasesComputed() {
  const { p, symbol } = useWords();
  const [a, centre] = [symbol("a", "a"), symbol("D", "D")];
  const [period, angle] = [symbol("S", "S", "d"), symbol(String.raw`\varphi`, "phi", "°")];
  return (
    <>
      <Equation
        tex={String.raw`\frac{1}{S} = \frac{1}{T_V} - \frac{1}{T_E}`}
        reads={p("computed.synodic")}
        symbols={[period, symbol("T_V", "TV", "d"), symbol("T_E", "TE", "d")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \varphi = 360°\,\frac{t}{S} \\ x = D\,(1 - a\,\cos\varphi) \\ y = -D\,a\,\sin\varphi \end{gathered}`}
        reads={p("computed.place")}
        symbols={[angle, symbol("t", "t", "d"), period, symbol("x", "x"), symbol("y", "y"), centre, a]}
      />
      <Equation
        tex={String.raw`\cos i = \frac{d^2 + s^2 - 1}{2\,d\,s}`}
        reads={p("computed.angle")}
        symbols={[symbol("i", "i", "°"), symbol("d", "d"), symbol("s", "s")]}
      />
      <p>{p("computed.ours")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** What Galileo saw, what it decided and what not, and why she is brightest as a crescent. */
export function VenusphasesTrick() {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "phases" | "retrograde" | "halfmoon") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.letter")}</p>
      <p>{p("sweet.tycho")}</p>
      <p>{p("sweet.others")}</p>
      <p>{p("sweet.bright")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AreaChart />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`d = \sqrt{a^2 + 3} - 2a`}
        reads={p("sweet.best")}
        symbols={[symbol("d", "d"), symbol("a", "a")]}
      />
      <p>{p("sweet.measured")}</p>
      <p>
        {p("sweet.links")} {link("phases")}, {link("retrograde")}, {link("halfmoon")}
      </p>
    </>
  );
}
