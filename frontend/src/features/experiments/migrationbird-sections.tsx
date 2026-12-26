/**
 * The text below the play of the bird that keeps its home clock: `MigrationbirdModel`, `MigrationbirdComputed`,
 * `MigrationbirdTrick`.
 *
 * Apart from `migrationbird-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `migrationbird-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { ClockView } from "./migrationbird-views";
import type { Setup } from "./simulate/migrationbird";

/** How far east of home the trick's drawing stands, degrees: two hours by the clock. */
const EAST_DEG = 30;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.migrationbird.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.migrationbird.${key}`), symbol };
}

export function MigrationbirdModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\alpha = \alpha_0 + A - A_{\text{home}}`}
        reads={p("model.course")}
        symbols={[
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\alpha_0`, "alpha0", "°"),
          symbol("A", "A", "°"),
          symbol(String.raw`A_{\text{home}}`, "A_home", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\Delta\alpha \approx \Delta\lambda\,\sin\varphi`}
        reads={p("model.turn")}
        symbols={[
          symbol(String.raw`\Delta\alpha`, "d_alpha", "°"),
          symbol(String.raw`\Delta\lambda`, "d_lambda", "°"),
          symbol(String.raw`\varphi`, "phi", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \cos\frac{d}{R} = {}& \sin\varphi_1\sin\varphi_2 \\ & + \cos\varphi_1\cos\varphi_2\cos\lambda_{12} \end{aligned}`}
        reads={p("model.shortest")}
        symbols={[
          symbol("d", "d", "km"),
          symbol("R", "R", "km"),
          symbol(String.raw`\varphi_1,\ \varphi_2`, "phi12", "°"),
          symbol(String.raw`\lambda_{12}`, "lambda12", "°"),
        ]}
      />
      <p>{p("model.compasses")}</p>
      <p>{p("model.wind")}</p>
    </>
  );
}

export function MigrationbirdComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.nights")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Delta\varphi &= \frac{s\cos\alpha}{R} \\ \Delta\lambda &= \frac{s\sin\alpha + w}{R\cos\varphi_m} \end{aligned}`}
        reads={p("computed.step")}
        symbols={[
          symbol(String.raw`\Delta\varphi`, "d_phi", "rad"),
          symbol(String.raw`\Delta\lambda`, "d_lambda", "rad"),
          symbol("s", "s", "km"),
          symbol("w", "w", "km"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\varphi_m`, "phi_m", "°"),
          symbol("R", "R", "km"),
        ]}
      />
      <Equation
        tex={String.raw`\cos H = \frac{\sin h - \sin\varphi\sin\delta}{\cos\varphi\cos\delta}`}
        reads={p("computed.sunset")}
        symbols={[
          symbol("H", "H", "°"),
          symbol("h", "h", "°"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\delta`, "delta", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} x &= \cos H\sin\varphi - \tan\delta\cos\varphi \\ A &= 180^\circ + \operatorname{atan2}(\sin H,\ x) \end{aligned}`}
        reads={p("computed.azimuth")}
        symbols={[
          symbol("A", "A", "°"),
          symbol("x", "x"),
          symbol("H", "H", "°"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\delta`, "delta", "°"),
        ]}
      />
      <p>{p("computed.aim")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MigrationbirdTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.clock")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ClockView setup={setup} east={EAST_DEG} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.great")}</p>
      <p>{p("sweet.real")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {(["worldmap", "waggle", "sextant", "jetlag"] as const).map((exhibit) => (
          <li key={exhibit}>
            {p(`links.${exhibit}`)}{" "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}
