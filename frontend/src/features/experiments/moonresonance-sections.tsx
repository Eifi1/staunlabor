/**
 * The text below the play of the three moons in step: `MoonresonanceModel`, `MoonresonanceComputed`, `MoonresonanceTrick`.
 *
 * Apart from `moonresonance-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `moonresonance-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PlacesChart } from "./moonresonance-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.moonresonance.${part}.${key}`);
}

/** A sentence that leads to a neighbour, and the way there. */
function Neighbour({ says, to }: { says: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {says} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

const [IO, EUROPA, GANYMEDE] = ["I", "E", "G"].map((moon) => String.raw`\lambda_\mathrm{${moon}}`);
const INNER = String.raw`L_\mathrm{IE}`;
const OUTER = String.raw`L_\mathrm{EG}`;

export function MoonresonanceModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const longitudes = [
    { tex: IO, meaning: s("lam_i"), unit: "rad" },
    { tex: EUROPA, meaning: s("lam_e"), unit: "rad" },
    { tex: GANYMEDE, meaning: s("lam_g"), unit: "rad" },
  ];
  const places = [
    { tex: INNER, meaning: s("l_ie"), unit: "rad" },
    { tex: OUTER, meaning: s("l_eg"), unit: "rad" },
  ];
  const phi = { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} ${INNER} &= 2${EUROPA} - ${IO} \\ ${OUTER} &= 2${GANYMEDE} - ${EUROPA} \end{aligned}`}
        reads={m("places")}
        symbols={[...places, ...longitudes]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \varphi &= ${OUTER} - ${INNER} \\ &= ${IO} - 3${EUROPA} + 2${GANYMEDE} \\ &\approx 180^\circ \end{aligned}`}
        reads={m("angle")}
        symbols={[phi, ...places, ...longitudes]}
      />
      <Equation
        tex={String.raw`n_\mathrm{I} - 2n_\mathrm{E} = n_\mathrm{E} - 2n_\mathrm{G}`}
        reads={m("paces")}
        symbols={[
          { tex: String.raw`n_\mathrm{I}`, meaning: s("n_i"), unit: "°/d" },
          { tex: String.raw`n_\mathrm{E}`, meaning: s("n_e"), unit: "°/d" },
          { tex: String.raw`n_\mathrm{G}`, meaning: s("n_g"), unit: "°/d" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \ddot\varphi \approx \omega^2 \sin\varphi \\ \omega = \frac{2\pi}{T_\varphi} \end{gathered}`}
        reads={m("pendulum")}
        symbols={[
          phi,
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: String.raw`T_\varphi`, meaning: s("T"), unit: "s" },
        ]}
      />
      <p>{m("real")}</p>
      <p>{m("origin")}</p>
      <Neighbour says={m("io_link")} to="io" />
      <Neighbour says={m("kirkwood_link")} to="kirkwood" />
    </>
  );
}

export function MoonresonanceComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot{\vec r}_i = &-\frac{GM_i}{r_i^3}\,\vec r_i \\ &-\frac{3 J_2 R^2\,GM}{2\,r_i^5}\,\vec r_i \\ &+\sum_{j} Gm_j\left(\frac{\vec r_j - \vec r_i}{r_{ij}^3} - \frac{\vec r_j}{r_j^3}\right) \end{aligned}`}
        reads={c("force")}
        symbols={[
          { tex: String.raw`\vec r_i`, meaning: s("r"), unit: "m" },
          { tex: String.raw`\vec r_j`, meaning: s("rj"), unit: "m" },
          { tex: "r_{ij}", meaning: s("rij"), unit: "m" },
          { tex: "GM_i", meaning: s("gmi"), unit: "m³/s²" },
          { tex: "GM", meaning: s("gm"), unit: "m³/s²" },
          { tex: "Gm_j", meaning: s("gmj"), unit: "m³/s²" },
          { tex: "J_2", meaning: s("J2") },
          { tex: "R", meaning: s("R"), unit: "m" },
        ]}
      />
      <p>{c("start")}</p>
      <p>{c("limits")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function MoonresonanceTrick() {
  const w = useWords("sweet");
  const p = useWords("places");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("almost")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <PlacesChart />
        <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
      </figure>
      <p>{w("triple")}</p>
    </>
  );
}
