/**
 * The text below the trumpet's play: `TrumpetModel`, `TrumpetComputed`, `TrumpetTrick`.
 *
 * Apart from `trumpet-page.tsx` (the size limits): the page holds the state and the play, `trumpet-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { RowsChart } from "./trumpet-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.trumpet.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.trumpet.${key}`), symbol };
}

export function TrumpetModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["clarinet", "to_clarinet"],
    ["overtonesing", "to_overtonesing"],
    ["pipes", "to_pipes"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`f_n = \frac{(2n - 1)\,c}{4L}`}
        reads={p("model.pipe")}
        symbols={[symbol("f_n", "fn", "Hz"), symbol("n", "n"), symbol("c", "c", "m/s"), symbol("L", "L", "m")]}
      />
      <Equation
        tex={String.raw`f_n \approx n\,f_s, \qquad n \ge 3`}
        reads={p("model.row")}
        symbols={[symbol("f_n", "fn", "Hz"), symbol("n", "n"), symbol("f_s", "fs", "Hz")]}
      />
      <Equation
        tex={String.raw`\sqrt{f_{n-1}\,f_n} < f_L < \sqrt{f_n\,f_{n+1}}`}
        reads={p("model.lips")}
        symbols={[symbol("f_L", "fl", "Hz"), symbol("f_n", "fn", "Hz"), symbol("n", "n")]}
      />
      <p>{p("model.measured")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function TrumpetComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} p' &= -\frac{2\pi f\,\rho}{S}\,U \\ U' &= \frac{k^{2}\,S}{2\pi f\,\rho}\,p \end{aligned}`}
        reads={p("computed.wave")}
        symbols={[
          symbol("p", "p", "Pa"),
          symbol("U", "U", "m³/s"),
          symbol("f", "f", "Hz"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("S", "S", "m²"),
          symbol("k", "k", "1/m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} U(0) &= 0 \\ p(L) &= -0.6133\,r\,p'(L) \end{aligned}`}
        reads={p("computed.ends")}
        symbols={[symbol("U", "U", "m³/s"), symbol("p", "p", "Pa"), symbol("L", "L", "m"), symbol("r", "r", "m")]}
      />
      <Equation
        tex={String.raw`k = \frac{2\pi f}{c}\left(1 + \frac{1.044}{r}\sqrt{\frac{\ell\,c}{2\pi f}}\right)`}
        reads={p("computed.drag")}
        symbols={[
          symbol("k", "k", "1/m"),
          symbol("f", "f", "Hz"),
          symbol("c", "c", "m/s"),
          symbol("r", "r", "m"),
          symbol(String.raw`\ell`, "ell", "m"),
        ]}
      />
      <p>{p("computed.rule")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TrumpetTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.pipe")}</p>
      <p>{p("sweet.bell")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RowsChart />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.row")}</p>
      <p>{p("sweet.tune")}</p>
      <p>{p("sweet.real")}</p>
      <p>{p("sweet.valve")}</p>
    </>
  );
}
