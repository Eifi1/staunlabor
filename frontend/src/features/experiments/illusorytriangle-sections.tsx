/**
 * The text below the play of the triangle nobody drew: `IllusorytriangleModel`, `IllusorytriangleComputed`,
 * `IllusorytriangleTrick`. Apart from `illusorytriangle-page.tsx` for the size limits (Marcel, 2026-12-11).
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { LeewayChart } from "./illusorytriangle-views";
import type { Discs } from "./simulate/illusorytriangle";

/** The exhibits nearest to this one: also seen, and also not there. */
const NEIGHBOURS = ["hermann", "blindspot", "neckercube"] as const;

function useWords() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.illusorytriangle.${key}`);
  const symbol = (tex: string, key: string, unit?: string) => ({ tex, meaning: p(`symbols.${key}`), unit });
  return { t, p, symbol };
}

export function IllusorytriangleModel() {
  const { t, p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`0 \le R\cos\theta \le r`}
        reads={p("model.relatable")}
        symbols={[symbol("R", "R", "cm"), symbol("r", "r", "cm"), symbol(String.raw`\theta`, "theta", "°")]}
      />
      <p>{p("model.nature")}</p>
      <Equation
        tex={String.raw`m = L\,\sin\varphi \le D\,\tan 15'`}
        reads={p("model.miss")}
        symbols={[
          symbol("m", "m", "cm"),
          symbol("L", "L", "cm"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol("D", "D", "cm"),
        ]}
      />
      <p>{p("model.doubt")}</p>
      <Equation
        tex={String.raw`S = \frac{d}{d + g}`}
        reads={p("model.support")}
        symbols={[symbol("S", "S"), symbol("d", "d", "cm"), symbol("g", "g", "cm")]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.brain")}</p>
      <p>
        {p("model.see_also")}{" "}
        {NEIGHBOURS.map((exhibit, k) => (
          <Fragment key={exhibit}>
            {k > 0 && ", "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </Fragment>
        ))}
      </p>
    </>
  );
}

export function IllusorytriangleComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \varphi_0 = \beta - \arcsin\!\left(\frac{d}{2L}\,\sin 2\beta\right) \\[4pt] \beta = \tfrac12\,\lvert\kappa - 60^\circ\rvert \end{gathered}`}
        reads={p("computed.free")}
        symbols={[
          symbol(String.raw`\varphi_0`, "phi0", "°"),
          symbol(String.raw`\beta`, "beta", "°"),
          symbol(String.raw`\kappa`, "kappa", "°"),
          symbol("d", "disc", "cm"),
          symbol("L", "L", "cm"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} g = 2\beta\,\frac{t}{\tan\beta} \\[4pt] t = \frac{L}{2\cos\beta} - \frac d2 \end{gathered}`}
        reads={p("computed.arc")}
        symbols={[
          symbol("g", "g", "cm"),
          symbol(String.raw`\beta`, "beta_rad", "rad"),
          symbol("t", "t", "cm"),
          symbol("L", "L", "cm"),
          symbol("d", "disc", "cm"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function IllusorytriangleTrick({ start }: { start: Discs | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.leeway")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LeewayChart start={start} />
          <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
        </figure>
      )}
    </>
  );
}
