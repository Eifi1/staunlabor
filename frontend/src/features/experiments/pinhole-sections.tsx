/**
 * The text below the pinhole's play: `PinholeModel`, `PinholeComputed`, `PinholeTrick`.
 *
 * Apart from `pinhole-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pinhole-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { DiscsView } from "./pinhole-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.pinhole.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.pinhole.${key}`), symbol };
}

export function PinholeModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.sun_intro")}</p>
      <Equation
        tex={String.raw`s = \theta\,L`}
        reads={p("model.sun")}
        symbols={[symbol("s", "s", "mm"), symbol(String.raw`\theta`, "theta", "rad"), symbol("L", "L", "mm")]}
      />
      <p>{p("model.hole_intro")}</p>
      <Equation
        tex={String.raw`B = s + d`}
        reads={p("model.edge")}
        symbols={[symbol("B", "B", "mm"), symbol("d", "d", "mm")]}
      />
      <Equation
        tex={String.raw`L_= = \frac{d}{\theta} \approx 107\,d`}
        reads={p("model.even")}
        symbols={[symbol("L_=", "Leven", "mm")]}
      />
      <p>{p("model.wave_intro")}</p>
      <Equation
        tex={String.raw`a = 2.44\,\frac{\lambda L}{d}`}
        reads={p("model.spread")}
        symbols={[symbol("a", "a", "mm"), symbol(String.raw`\lambda`, "lambda", "mm")]}
      />
      <Equation
        tex={String.raw`d_\text{b} = \sqrt{2.44\,\lambda L}`}
        reads={p("model.best")}
        symbols={[symbol(String.raw`d_\text{b}`, "db", "mm")]}
      />
      <p>{p("model.limit")}</p>
      <p>{p("model.slant")}</p>
    </>
  );
}

export function PinholeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\frac{E}{E_0} = \frac{A_\text{seen}}{A_\text{Sun}}`}
        reads={p("computed.light")}
        symbols={[
          symbol("E", "E", "W/m²"),
          symbol("E_0", "E0", "W/m²"),
          symbol(String.raw`A_\text{seen}`, "Aseen", "mm²"),
          symbol(String.raw`A_\text{Sun}`, "Asun", "mm²"),
        ]}
      />
      <p>{p("computed.strips")}</p>
      <Equation
        tex={String.raw`b = \sqrt{d^2 + a^2}`}
        reads={p("computed.blur")}
        symbols={[symbol("b", "b", "mm"), symbol("d", "d", "mm"), symbol("a", "a", "mm")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function PinholeTrick() {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DiscsView />
        <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
      </figure>
      <p>{p("sweet.far")}</p>
      <p>{p("sweet.eclipse")}</p>
      <p>{p("sweet.history")}</p>
      <p>{p("sweet.eyes")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {(["camera", "eclipse", "eye"] as const).map((exhibit) => (
          <li key={exhibit}>
            {p(`links.${exhibit}`)}{" "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}
