/**
 * The text below the kneaded moon's play: `IoModel`, `IoComputed`, `IoTrick`.
 *
 * Apart from `io-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `io-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LapChart } from "./io-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.io.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The bulge, and the heat its changing makes. */
function KneadingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`h = \frac{5}{3}\,k_2\,\frac{M}{m}\left(\frac{R}{r}\right)^{3} R`}
        reads={m("bulge")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "k_2", meaning: s("k2") },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{m("change")}</p>
      <p>{m("rise_doubt")}</p>
      <Equation
        tex={String.raw`P = \frac{21}{2}\,\frac{k_2}{Q}\,\frac{G M^2 R^5 n}{a^6}\,e^2`}
        reads={m("heat")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: "k_2/Q", meaning: s("loss") },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <p>{m("numbers")}</p>
    </>
  );
}

/** How the ellipse would grow round without the neighbours. */
function FadingEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <Equation
      tex={String.raw`\begin{gathered} e = e_0\,\exp(-t/\tau) \\ \tau = \frac{G M m\,e^2}{a\,P} \end{gathered}`}
      reads={m("fade")}
      symbols={[
        { tex: "e", meaning: s("e") },
        { tex: "e_0", meaning: s("e0") },
        { tex: "t", meaning: s("t"), unit: "s" },
        { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
        { tex: "M", meaning: s("M"), unit: "kg" },
        { tex: "m", meaning: s("m"), unit: "kg" },
        { tex: "a", meaning: s("a"), unit: "m" },
        { tex: "P", meaning: s("P"), unit: "W" },
      ]}
    />
  );
}

export function IoModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <KneadingEquations />
      <FadingEquation />
      <p>{m("real")}</p>
      <Linked text={m("tides")} exhibit="tides" />
      <Linked text={m("roche")} exhibit="roche" />
      <Linked text={m("hawaii")} exhibit="hawaii" />
    </>
  );
}

export function IoComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathcal{M} = E - e\,\sin E \\ r = a\,(1 - e\,\cos E) \end{gathered}`}
        reads={c("kepler")}
        symbols={[
          { tex: String.raw`\mathcal{M}`, meaning: s("Mlap"), unit: "rad" },
          { tex: "E", meaning: s("E"), unit: "rad" },
          { tex: "e", meaning: s("e") },
          { tex: "r", meaning: s("r"), unit: "km" },
          { tex: "a", meaning: s("a"), unit: "km" },
        ]}
      />
      <Equation
        tex={String.raw`n = \sqrt{\frac{G\,(M + m)}{a^3}}`}
        reads={c("lap")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "rad/s" },
          { tex: "G", meaning: s("G"), unit: "m³/(kg·s²)" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function IoTrick() {
  const w = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{w("why")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LapChart />
        <figcaption className="text-center text-caption text-muted">{t("experiments.io.chart.lap_caption")}</figcaption>
      </figure>
      <p>{w("neighbours")}</p>
      <p>{w("pays")}</p>
      <p>{w("europa")}</p>
      <Linked text={w("moonbrake")} exhibit="moonbrake" />
    </>
  );
}
