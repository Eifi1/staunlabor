/**
 * The text below the noon sun's play: `AnalemmaModel`, `AnalemmaComputed`, `AnalemmaTrick`.
 *
 * The page holds the state and the play, `analemma-views.tsx` the drawings.
 */
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./analemma-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ECCENTRICITY, PERIHELION_DEG, TILT_DEG } from "./simulate/analemma";

const EARTH = { eccentricity: ECCENTRICITY, tilt_deg: TILT_DEG, perihelion_deg: PERIHELION_DEG };

/** The texts of one part and the symbols' meanings. */
function useTexts(part: string) {
  const { t } = useTranslation();
  return {
    text: (key: string) => t(`experiments.analemma.${part}.${key}`),
    symbol: (tex: string, key: string, unit?: string) => ({
      tex,
      meaning: t(`experiments.analemma.symbols.${key}`),
      unit,
    }),
  };
}

/** The clock's error, and what the tilt and the ellipse each do to it. */
function CauseEquations() {
  const { text: m, symbol: s } = useTexts("model");
  return (
    <>
      <Equation
        tex={String.raw`\Delta t = 4\ \tfrac{\text{min}}{^\circ}\,(\Lambda - \alpha)`}
        reads={m("error")}
        symbols={[
          s(String.raw`\Delta t`, "dt", "min"),
          s(String.raw`\Lambda`, "Lambda", "°"),
          s(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{m("tilt_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tan\alpha = \cos\varepsilon\,\tan\lambda, \\ \sin\delta = \sin\varepsilon\,\sin\lambda \end{gathered}`}
        reads={m("tilt")}
        symbols={[
          s(String.raw`\lambda`, "lambda", "°"),
          s(String.raw`\varepsilon`, "epsilon", "°"),
          s(String.raw`\delta`, "delta", "°"),
        ]}
      />
      <p>{m("tilt_numbers")}</p>
      <p>{m("ellipse_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \Lambda - \lambda_{\text{p}} &= E - e\,\sin E, \\ \tan\frac{\lambda - \lambda_{\text{p}}}{2} &= \sqrt{\frac{1 + e}{1 - e}}\,\tan\frac{E}{2} \end{aligned}`}
        reads={m("ellipse")}
        symbols={[s(String.raw`\lambda_{\text{p}}`, "lambdap", "°"), s("E", "E", "rad"), s("e", "e")]}
      />
      <p>{m("ellipse_numbers")}</p>
    </>
  );
}

/** Both together, how the days add up to it, and where the photo shows the sun. */
function TogetherEquations() {
  const { text: m, symbol: s } = useTexts("model");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \Delta t \approx{} & -7.66\ \text{min}\cdot\sin(\Lambda - \lambda_{\text{p}}) \\ & + 9.86\ \text{min}\cdot\sin 2\Lambda \end{aligned}`}
        reads={m("sum")}
        symbols={[
          s(String.raw`\Delta t`, "dt", "min"),
          s(String.raw`\Lambda`, "Lambda", "°"),
          s(String.raw`\lambda_{\text{p}}`, "lambdap", "°"),
        ]}
      />
      <p>{m("sum_numbers")}</p>
      <Equation
        tex={String.raw`T = 24\ \text{h} + \Delta t_n - \Delta t_{n+1}`}
        reads={m("day")}
        symbols={[s("T", "T", "h"), s(String.raw`\Delta t_n`, "dtn", "min")]}
      />
      <p>{m("day_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sin x = \cos\delta\,\sin h, \\ \tan y = \frac{\tan\delta}{\cos h}, \\ h = \Lambda - \alpha \end{gathered}`}
        reads={m("photo")}
        symbols={[
          s("x", "x", "°"),
          s("y", "y", "°"),
          s("h", "h", "°"),
          s(String.raw`\delta`, "delta", "°"),
          s(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <p>{m("photo_numbers")}</p>
    </>
  );
}

export function AnalemmaModel() {
  const { text: m } = useTexts("model");
  return (
    <>
      <p>{m("intro")}</p>
      <CauseEquations />
      <TogetherEquations />
      <p>{m("mars")}</p>
    </>
  );
}

export function AnalemmaComputed() {
  const { t } = useTranslation();
  const { text: c, symbol: s } = useTexts("computed");
  const links: [Exhibit, string][] = [
    ["sundial", "link_sundial"],
    ["seasons", "link_seasons"],
    ["areas", "link_areas"],
  ];
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\Delta t(\lambda) = \Delta t(180^\circ - \lambda)`}
        reads={c("crossing")}
        symbols={[s(String.raw`\Delta t`, "dt", "min"), s(String.raw`\lambda`, "lambda", "°")]}
      />
      <p>{c("left_out")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {c(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function AnalemmaTrick() {
  const { text: w } = useTexts("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView orbit={EARTH} />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("numbers")}</p>
      <p>{w("lost")}</p>
    </>
  );
}
