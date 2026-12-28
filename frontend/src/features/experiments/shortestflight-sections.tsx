/**
 * The text below the string on the globe: `ShortestflightModel`, `ShortestflightComputed`, `ShortestflightTrick`.
 *
 * Apart from `shortestflight-page.tsx` (the state and the play) and `shortestflight-views.tsx` (the drawings) from the first line.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { StringChart } from "./shortestflight-views";
import type { Flight } from "./simulate/shortestflight";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shortestflight.symbols.${key}`),
    unit,
  });
  const p = (key: string) => t(`experiments.shortestflight.${key}`);
  return {
    p,
    symbol,
    phi12: symbol(String.raw`\varphi_1,\ \varphi_2`, "phi12", "rad"),
    dlam: symbol(String.raw`\Delta\lambda`, "dlam", "rad"),
    radius: symbol("R", "R", "km"),
  };
}

export function ShortestflightModel() {
  const { t } = useTranslation();
  const { p, symbol, phi12, dlam, radius } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \cos c ={}& \sin\varphi_1 \sin\varphi_2 \\ &+ \cos\varphi_1 \cos\varphi_2 \cos\Delta\lambda \\ d ={}& R\,c \end{aligned}`}
        reads={p("model.great")}
        symbols={[symbol("d", "d", "km"), symbol("c", "c", "rad"), phi12, dlam, radius]}
      />
      <Equation
        tex={String.raw`\begin{gathered} y = \operatorname{arsinh}(\tan\varphi) \\ \tan\beta = \frac{\Delta\lambda}{y_2 - y_1} \\ \ell = \frac{R\,\lvert\varphi_2 - \varphi_1\rvert}{\lvert\cos\beta\rvert} \end{gathered}`}
        reads={p("model.line")}
        symbols={[
          symbol("y", "y"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\beta`, "beta", "°"),
          dlam,
          symbol(String.raw`\ell`, "l", "km"),
          phi12,
          radius,
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \cos\varphi \cdot \sin\alpha = \text{const} \\ \cos\varphi_{\max} = \cos\varphi_1 \cdot \lvert\sin\alpha_1\rvert \end{gathered}`}
        reads={p("model.course")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\alpha_1`, "alpha1", "°"),
          symbol(String.raw`\varphi_1`, "phi1", "°"),
          symbol(String.raw`\varphi_{\max}`, "phimax", "°"),
        ]}
      />
      <p>{p("model.course_numbers")}</p>
      <p>{p("model.when")}</p>
      <p>{p("model.real")}</p>
      <p>
        {p("model.map")}{" "}
        <TextLink href={exhibitEntry("worldmap").path}>{t("experiments.exhibits.worldmap.title")}</TextLink>
      </p>
    </>
  );
}

export function ShortestflightComputed() {
  const { p, symbol, phi12, dlam, radius } = useWords();
  return (
    <>
      <p>{p("computed.string")}</p>
      <Equation
        tex={String.raw`L = R\,(c_1 + c_2)`}
        reads={p("computed.length")}
        symbols={[symbol("L", "L", "km"), symbol("c_1,\\ c_2", "c12", "rad"), radius]}
      />
      <Equation
        tex={String.raw`\tan\varphi_m = \frac{\tan\varphi_1 + \tan\varphi_2}{2 \cos(\Delta\lambda/2)}`}
        reads={p("computed.best")}
        symbols={[symbol(String.raw`\varphi_m`, "phim", "°"), phi12, dlam]}
      />
      <Equation
        tex={String.raw`\vec{p}(s) = \frac{\sin((1-s)\,c)\,\vec{a} + \sin(s\,c)\,\vec{b}}{\sin c}`}
        reads={p("computed.way")}
        symbols={[
          symbol(String.raw`\vec{p}`, "p"),
          symbol("s", "s"),
          symbol(String.raw`\vec{a},\ \vec{b}`, "ab"),
          symbol("c", "c", "rad"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShortestflightTrick({ flight }: { flight: Flight | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {flight && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <StringChart flight={flight} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.greenland")}</p>
    </>
  );
}
