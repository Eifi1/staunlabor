/**
 * The text below the play of "Water that stands": `JellyModel`, `JellyComputed`, `JellyTrick`.
 *
 * `jelly-page.tsx` holds the state and the play, `jelly-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { NetChart } from "./jelly-views";
import { figures, type Jelly } from "./simulate/jelly";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.jelly.${part}.${key}`);
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The symbols more than one formula uses. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    h: { tex: "h", meaning: s("h"), unit: "g" },
    h0: { tex: "h_0", meaning: s("h0"), unit: "g" },
    c: { tex: "c", meaning: s("c"), unit: "g" },
    chi: { tex: String.raw`\chi`, meaning: s("chi") },
    chiS: { tex: String.raw`\chi_\text{s}`, meaning: s("chiS") },
    T: { tex: "T", meaning: s("T"), unit: "°C" },
    Ts: { tex: String.raw`T_\text{s}`, meaning: s("Ts"), unit: "°C" },
    Tm: { tex: String.raw`T_\text{m}`, meaning: s("Tm"), unit: "°C" },
    w: { tex: "w", meaning: s("w"), unit: "°C" },
    G: { tex: "G", meaning: s("G"), unit: "Pa" },
  };
}

export function JellyModel() {
  const m = useWords("model");
  const { s, h, h0, c, chi, chiS, T, Ts, Tm, w, G } = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex={String.raw`h = \chi\, c`} reads={m("helices")} symbols={[h, chi, c]} />
      <p>{m("wound")}</p>
      <Equation
        tex={String.raw`G = G_2 \left(\frac{h}{h_0} - 1\right)^{1.82}`}
        reads={m("stiffness")}
        symbols={[G, { tex: "G_2", meaning: s("G2"), unit: "Pa" }, h, h0]}
      />
      <p>{m("strong")}</p>
      <Equation
        tex={String.raw`\chi = \chi_\text{s}\,\frac{1 + e^{(T_\text{s} - T_\text{m})/w}}{1 + e^{(T - T_\text{m})/w}}`}
        reads={m("melting")}
        symbols={[chi, chiS, T, Ts, Tm, w]}
      />
      <Equation
        tex={String.raw`\begin{aligned} T_\text{m} &= 36 - 0.404\,(36 - T_\text{s}) \\ w &= \frac{2 + 0.269\,(36 - T_\text{s})}{3.53} \end{aligned}`}
        reads={m("middle")}
        symbols={[Tm, Ts, w]}
      />
      <p>{m("mouth")}</p>
      <p>{m("pineapple")}</p>
      <Linked text={m("rubber")} exhibit="vulcanise" />
      <Linked text={m("powder")} exhibit="diaper" />
    </>
  );
}

export function JellyComputed() {
  const c = useWords("computed");
  const { s, h0, c: grams, chiS, Ts, Tm, w, G } = useSymbols();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} q &= \frac{\chi_\text{s}\, c}{h_0}\left(1 + e^{(T_\text{s} - T_\text{m})/w}\right) \\ T_* &= T_\text{m} + w \ln(q - 1) \end{aligned}`}
        reads={c("falls")}
        symbols={[
          { tex: "T_*", meaning: s("runs"), unit: "°C" },
          { tex: "q", meaning: s("q") },
          chiS,
          grams,
          h0,
          Ts,
          Tm,
          w,
        ]}
      />
      <Equation
        tex={String.raw`\varepsilon = \frac{\rho g H}{6\,G}`}
        reads={c("sag")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("sag") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "H", meaning: s("H"), unit: "m" },
          G,
        ]}
      />
      <Equation
        tex={String.raw`\xi = \left(\frac{k T_\text{K}}{G}\right)^{1/3}`}
        reads={c("mesh")}
        symbols={[
          { tex: String.raw`\xi`, meaning: s("xi"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
          { tex: String.raw`T_\text{K}`, meaning: s("TK"), unit: "K" },
          G,
        ]}
      />
      <p>{c("picture")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function JellyTrick({ jelly }: { jelly: Jelly }) {
  const s = useWords("sweet");
  const n = useWords("net");
  return (
    <>
      <p>{s("answer")}</p>
      <p>{s("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <NetChart shown={figures(jelly)} />
        <figcaption className="text-center text-caption text-muted">{n("caption")}</figcaption>
      </figure>
      <p>{s("water")}</p>
    </>
  );
}
