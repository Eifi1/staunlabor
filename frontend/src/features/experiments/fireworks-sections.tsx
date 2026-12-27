/**
 * The text below the play of the ball of sparks: `FireworksModel`, `FireworksComputed`, `FireworksTrick`.
 *
 * Apart from `fireworks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `fireworks-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./fireworks-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.fireworks.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.fireworks.${key}`), symbol };
}

const CD = String.raw`C_\mathrm{D}`;

export function FireworksModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["flamecolour", "to_flamecolour"],
    ["thunder", "to_thunder"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\vec r = v\,t\,\vec n + \tfrac12\,\vec g\,t^2`}
        reads={p("model.free")}
        symbols={[
          symbol(String.raw`\vec r`, "r", "m"),
          symbol("v", "v", "m/s"),
          symbol("t", "t", "s"),
          symbol(String.raw`\vec n`, "n"),
          symbol(String.raw`\vec g`, "g", "m/s²"),
        ]}
      />
      <p>{p("model.flying")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}\vec v}{\mathrm{d}t} = \vec g - k\,|\vec v|\,\vec v \\ k = \frac{\rho\,${CD}\,A}{2\,m} \end{gathered}`}
        reads={p("model.air")}
        symbols={[
          symbol(String.raw`\vec v`, "vt", "m/s"),
          symbol(String.raw`\vec g`, "g", "m/s²"),
          symbol("k", "k", "1/m"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(CD, "CD"),
          symbol("A", "A", "m²"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("model.colour")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function FireworksComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.shells")}</p>
      <Equation
        tex={String.raw`v = \frac{\mathrm{e}^{\,k\,B/2} - 1}{k\,T}`}
        reads={p("computed.speed")}
        symbols={[symbol("v", "v", "m/s"), symbol("k", "k", "1/m"), symbol("B", "B", "m"), symbol("T", "T", "s")]}
      />
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FireworksTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.equal")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.fall")}</p>
      <p>{p("sweet.evens")}</p>
    </>
  );
}
