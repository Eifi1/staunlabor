/**
 * The text parts of the page on the balloon in the car: `CarballoonModel`, `CarballoonComputed`, `CarballoonTrick`.
 *
 * Apart from `carballoon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `carballoon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SlopeView } from "./carballoon-views";
import { exhibitEntry } from "./exhibits";
import type { CarballoonFigures, Drive } from "./simulate/carballoon";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.carballoon.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.carballoon.${key}`), symbol };
}

export function CarballoonModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.air")}</p>
      <Equation
        tex={String.raw`\Delta p = \rho\,a\,L`}
        reads={p("model.pressure")}
        symbols={[
          symbol(String.raw`\Delta p`, "dp", "Pa"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("a", "a", "m/s²"),
          symbol("L", "cabin", "m"),
        ]}
      />
      <p>{p("model.pressure_numbers")}</p>
      <Equation
        tex={String.raw`\tan\varphi = \frac{a}{g}`}
        reads={p("model.slant")}
        symbols={[symbol(String.raw`\varphi`, "phi", "°"), symbol("a", "a", "m/s²"), symbol("g", "g", "m/s²")]}
      />
      <p>{p("model.slant_numbers")}</p>
      <p>{p("model.sign")}</p>
      <Equation
        tex={String.raw`a = \frac{v^2}{r}`}
        reads={p("model.bend")}
        symbols={[symbol("a", "a_side", "m/s²"), symbol("v", "v", "m/s"), symbol("r", "r", "m")]}
      />
      <p>{p("model.bend_numbers")}</p>
    </>
  );
}

export function CarballoonComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot\varphi = &-\frac{k}{l}\,(g\sin\varphi - a\cos\varphi) \\ &- c\,|\dot\varphi|\,\dot\varphi \end{aligned}`}
        reads={p("computed.swing")}
        symbols={[
          symbol(String.raw`\varphi`, "phi_now", "rad"),
          symbol("k", "k"),
          symbol("l", "l", "m"),
          symbol("c", "c"),
          symbol("a", "a", "m/s²"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} k = \frac{|\rho V - m|}{m + \tfrac12\rho V} \\ c = \frac{\rho\,C_D A\,l}{2m + \rho V} \end{gathered}`}
        reads={p("computed.moved")}
        symbols={[
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("V", "volume", "m³"),
          symbol("m", "m", "kg"),
          symbol("C_D", "drag"),
          symbol("A", "area", "m²"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** `start` and `shown`: the start's drive and its figures, once they are there. */
export function CarballoonTrick({ start, shown }: { start?: Drive; shown: CarballoonFigures | null }) {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.slope")}</p>
      {start && shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SlopeView drive={start} shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.same")}</p>
      <p>{p("sweet.fall")}</p>
      <p>
        {p("sweet.ear")}{" "}
        <TextLink href={exhibitEntry("falseclimb").path}>{t("experiments.exhibits.falseclimb.title")}</TextLink>
      </p>
    </>
  );
}
