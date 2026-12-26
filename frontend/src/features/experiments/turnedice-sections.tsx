/**
 * The text below the play of the block that floats: `TurnediceModel`, `TurnediceComputed`, `TurnediceTrick`.
 *
 * Apart from `turnedice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `turnedice-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { TrickView } from "./turnedice-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.turnedice.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.turnedice.${key}`), symbol };
}

const LINKS = [
  ["ship", "to_ship"],
  ["iceberg", "to_iceberg"],
] as const;
const ALPHA = String.raw`\alpha`;
const THETA = String.raw`\theta`;

export function TurnediceModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} E(\theta) = m\,g\,z(\theta) \\ \alpha = \frac{\rho}{\rho_w} \end{gathered}`}
        reads={p("model.energy")}
        symbols={[
          symbol("E", "E", "J"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol("z", "z", "m"),
          symbol(THETA, "theta", "rad"),
          symbol(ALPHA, "alpha"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol(String.raw`\rho_w`, "rhow", "kg/m³"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} z_\text{0} &= \tfrac12\,H\,(1 - \alpha) \\ z_\text{90} &= \tfrac12\,W\,(1 - \alpha) \end{aligned}`}
        reads={p("model.flat")}
        symbols={[
          symbol(String.raw`z_\text{0}`, "z0", "m"),
          symbol(String.raw`z_\text{90}`, "z90", "m"),
          symbol("H", "H", "m"),
          symbol("W", "W", "m"),
          symbol(ALPHA, "alpha"),
        ]}
      />
      <Equation
        tex={String.raw`\overline{GM} = \frac{W^2}{12\,\alpha\,H} - \tfrac12\,H\,(1 - \alpha)`}
        reads={p("model.gm")}
        symbols={[
          symbol(String.raw`\overline{GM}`, "GM", "m"),
          symbol("W", "W", "m"),
          symbol("H", "H", "m"),
          symbol(ALPHA, "alpha"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{W}{H} > \sqrt{6\,\alpha\,(1 - \alpha)}`}
        reads={p("model.critical")}
        symbols={[symbol("W", "W", "m"), symbol("H", "H", "m"), symbol(ALPHA, "alpha")]}
      />
      <p>{p("model.leans")}</p>
      <p>{p("model.real")}</p>
      {LINKS.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function TurnediceComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.pieces")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \theta'' ={}& -\frac{12\,g\,z'(\theta)}{W^2 + H^2} \\ & - c\,\sqrt{\frac{g}{H}}\;\theta' \end{aligned}`}
        reads={p("computed.turn")}
        symbols={[
          symbol(THETA, "theta", "rad"),
          symbol("g", "g", "m/s²"),
          symbol("z'", "arm", "m"),
          symbol("W", "W", "m"),
          symbol("H", "H", "m"),
          symbol("c", "c"),
        ]}
      />
      <p>{p("computed.drag")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function TurnediceTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.hill")}</p>
      <p>{p("sweet.wide")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.light")}</p>
      <p>{p("sweet.melting")}</p>
    </>
  );
}
