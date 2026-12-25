/**
 * The text below the cracking joint's play: `KnucklecrackModel`, `KnucklecrackComputed`, `KnucklecrackTrick`. The page holds
 * the state and the play, `knucklecrack-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { CamerasChart } from "./knucklecrack-views";

/** The two exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["pistolshrimp", "to_pistolshrimp"],
    ["soda", "to_soda"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.knucklecrack.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function KnucklecrackModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.knucklecrack.model.${key}`);
  const s = (key: string) => t(`experiments.knucklecrack.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p = p_0 - \frac{w}{2\pi R_m^2 A}\,B \\[4pt] B = \frac{1}{(1-\varepsilon)^2} - \frac{1}{(1-\varepsilon\cos\theta_1)^2} \\[4pt] \varepsilon = 1 - \frac{h}{R_p - R_m} \end{gathered}`}
        reads={m("pressure")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "w", meaning: s("w"), unit: "N" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "R_m", meaning: s("rm"), unit: "m" },
          { tex: "R_p", meaning: s("rp"), unit: "m" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "°" },
          { tex: "A", meaning: s("a") },
          { tex: "B", meaning: s("b") },
        ]}
      />
      <p>{m("tears")}</p>
      <p>{m("width")}</p>
      <Equation
        tex={String.raw`\frac{dR}{dt} = -\Lambda D \left(\frac{1}{R} + \frac{1}{\sqrt{\pi D t}}\right)`}
        reads={m("dissolves")}
        symbols={[
          { tex: "R", meaning: s("r"), unit: "m" },
          { tex: "t", meaning: s("time"), unit: "s" },
          { tex: "D", meaning: s("d"), unit: "m²/s" },
          { tex: String.raw`\Lambda`, meaning: s("lambda") },
        ]}
      />
      <p>{m("wait")}</p>
      <Neighbours />
    </>
  );
}

export function KnucklecrackComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.knucklecrack.computed.${key}`);
  const s = (key: string) => t(`experiments.knucklecrack.symbols.${key}`);
  return (
    <>
      <p>{c("numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} A ={}& \frac{1}{\varepsilon\,n} + \frac{\ln n}{\varepsilon^2} - \frac{\cos\theta_1}{\varepsilon\,f} \\ &- \frac{\ln f}{\varepsilon^2} - \frac{\sin^2\theta_1}{2 f^2} \\[4pt] n ={}& 1 - \varepsilon \\ f ={}& 1 - \varepsilon\cos\theta_1 \end{aligned}`}
        reads={c("whole")}
        symbols={[
          { tex: "A", meaning: s("a") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "°" },
          { tex: "n,\\ f", meaning: s("nf") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T = \frac{R_0^2}{2\Lambda D}\; e^{-\frac{2a}{b}\arctan\frac{b}{a}} \\[4pt] a = \frac{\Lambda}{\sqrt{\pi}}, \quad b = \sqrt{2\Lambda - a^2} \end{gathered}`}
        reads={c("life")}
        symbols={[
          { tex: "T", meaning: s("t"), unit: "s" },
          { tex: "R_0", meaning: s("r0"), unit: "m" },
          { tex: "D", meaning: s("d"), unit: "m²/s" },
          { tex: String.raw`\Lambda`, meaning: s("lambda") },
          { tex: "a,\\ b", meaning: s("ab") },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function KnucklecrackTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.knucklecrack.sweet.${key}`);
  return (
    <>
      <p>{w("birth")}</p>
      <p>{w("collapse")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CamerasChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("open")}</p>
    </>
  );
}
