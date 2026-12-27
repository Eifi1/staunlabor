/**
 * The text below the guitar pickup's play: `GuitarpickupModel`, `GuitarpickupComputed`, `GuitarpickupTrick`. The page
 * holds the state and the play, `guitarpickup-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PlaceChart } from "./guitarpickup-views";
import type { Setup } from "./simulate/guitarpickup";

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** From the moving string to the voltage, and how fast each partial moves. */
function StringEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.guitarpickup.model.${key}`);
  const s = (key: string) => t(`experiments.guitarpickup.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`U = -N\,\frac{\mathrm d\Phi}{\mathrm dt} \;\propto\; \dot y(x, t)`}
        reads={m("faraday")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "Wb" },
          { tex: String.raw`\dot y`, meaning: s("ydot"), unit: "m/s" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{m("faraday_after")}</p>
      <Equation
        tex={String.raw`\begin{aligned} v_n &= 2\pi\,n f_1\,|a_n| \\ a_n &= \frac{2h\,\sin(n\pi\beta)}{n^2\pi^2\,\beta(1-\beta)} \end{aligned}`}
        reads={m("partials")}
        symbols={[
          { tex: "v_n", meaning: s("vn"), unit: "m/s" },
          { tex: "n", meaning: s("n") },
          { tex: "f_1", meaning: s("f1"), unit: "Hz" },
          { tex: "a_n", meaning: s("an"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
    </>
  );
}

/** What the place, the width and a second coil do. */
function PlaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.guitarpickup.model.${key}`);
  const s = (key: string) => t(`experiments.guitarpickup.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} R(f) &= \left|\sin\frac{\pi x f}{L_0 f_0}\right| \\ f_{\mathrm s} &= \frac{L_0 f_0}{x}: \quad R(f_{\mathrm s}) = 0 \end{aligned}`}
        reads={m("place")}
        symbols={[
          { tex: "R", meaning: s("R") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "L_0", meaning: s("L0"), unit: "m" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`f_{\mathrm s}`, meaning: s("fs"), unit: "Hz" },
        ]}
      />
      <p>{m("place_numbers")}</p>
      <Equation
        tex={String.raw`\frac{\sin u}{u},\qquad u = \frac{\pi w f}{2 L_0 f_0}`}
        reads={m("width")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} S &= \textstyle\sum_i m_i c_i\, S_i \\ B &= \textstyle\sum_i c_i\, b \end{aligned}`}
        reads={m("coils")}
        symbols={[
          { tex: "S", meaning: s("S"), unit: "m/s" },
          { tex: "S_i", meaning: s("Si"), unit: "m/s" },
          { tex: "B", meaning: s("B"), unit: "m/s" },
          { tex: "b", meaning: s("b"), unit: "m/s" },
          { tex: "m_i", meaning: s("mi") },
          { tex: "c_i", meaning: s("ci") },
        ]}
      />
      <p>{m("coils_numbers")}</p>
    </>
  );
}

export function GuitarpickupModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.guitarpickup.model.intro")}</p>
      <StringEquations />
      <PlaceEquations />
      <Linked text={t("experiments.guitarpickup.model.to_pluck")} exhibit="pluck" />
    </>
  );
}

export function GuitarpickupComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.guitarpickup.computed.${key}`);
  const s = (key: string) => t(`experiments.guitarpickup.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot y = \tfrac v2\,\bigl[&Y'(x + vt) \\ &- Y'(x - vt)\bigr] \end{aligned}`}
        reads={c("waves")}
        symbols={[
          { tex: "Y", meaning: s("Y"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function GuitarpickupTrick({ start, bridge }: { start: Setup | null; bridge: number }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.guitarpickup.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("press")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlaceChart neck={start} bridge={{ ...start, pickup_m: bridge }} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.guitarpickup.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
