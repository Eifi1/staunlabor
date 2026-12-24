/**
 * The text below the swaying footbridge's play: `FootbridgeModel`, `FootbridgeComputed`, `FootbridgeTrick`.
 *
 * Apart from `footbridge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `footbridge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { SteadyChart } from "./footbridge-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.footbridge.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.footbridge.${key}`), symbol };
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

/** The bridge, one swinging mass, and the walker whose step it shifts. */
function MotionEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`M\,\ddot X + B\,\dot X + K\,X = G \sum_{i=1}^{N} \sin\Theta_i`}
        reads={p("model.bridge")}
        symbols={[
          symbol("X", "X", "m"),
          symbol("M", "M", "kg"),
          symbol("B", "B", "kg/s"),
          symbol("K", "K", "kg/s²"),
          symbol("G", "G", "N"),
          symbol("N", "N"),
          symbol(String.raw`\Theta_i`, "Theta", "rad"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot\Theta_i &= \Omega_i + C\,A\,\sin\!\left(\Psi - \Theta_i + \tfrac{\pi}{2}\right) \\ X &= A \sin\Psi \end{aligned}`}
        reads={p("model.walker")}
        symbols={[
          symbol(String.raw`\Omega_i`, "Omegai", "rad/s"),
          symbol("C", "C", "1/(m·s)"),
          symbol("A", "A", "m"),
          symbol(String.raw`\Psi`, "Psi", "rad"),
          symbol(String.raw`\Theta_i`, "Theta", "rad"),
          symbol("X", "X", "m"),
        ]}
      />
      <p>{p("model.fitted")}</p>
    </>
  );
}

/** The two critical numbers: the model's and the engineers'. */
function NumberEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`N_\text{c} = \frac{4\zeta}{\pi}\,\frac{K}{G\,C\,P_0}, \qquad P_0 = \frac{1}{\sqrt{2\pi}\,\sigma}`}
        reads={p("model.critical")}
        symbols={[
          symbol(String.raw`N_\text{c}`, "Nc"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol("K", "K", "kg/s²"),
          symbol("G", "G", "N"),
          symbol("C", "C", "1/(m·s)"),
          symbol("P_0", "P0", "s/rad"),
          symbol(String.raw`\sigma`, "sigma", "rad/s"),
        ]}
      />
      <p>{p("model.critical_numbers")}</p>
      <p>{p("model.balance")}</p>
      <Equation
        tex={String.raw`N_\text{L} = \frac{8\pi\,\zeta\,f\,M}{k}`}
        reads={p("model.arup")}
        symbols={[
          symbol(String.raw`N_\text{L}`, "NL"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol("f", "f", "Hz"),
          symbol("M", "M", "kg"),
          symbol("k", "k", "N·s/m"),
        ]}
      />
      <p>{p("model.arup_numbers")}</p>
    </>
  );
}

export function FootbridgeModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <MotionEquations />
      <NumberEquations />
      <p>{p("model.seen")}</p>
      <Linked text={p("model.metronomes")} exhibit="metronomes" />
    </>
  );
}

export function FootbridgeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.loop")}</p>
      <Equation
        tex={String.raw`\frac{N_\text{c}}{N} = \frac{2}{\pi}\int_{-\pi/2}^{\pi/2} \cos^2\!\theta\; e^{-(C A \sin\theta)^2/2\sigma^2}\,\mathrm{d}\theta`}
        reads={p("computed.steady")}
        symbols={[
          symbol(String.raw`N_\text{c}`, "Nc"),
          symbol("N", "N"),
          symbol("A", "Asteady", "m"),
          symbol("C", "C", "1/(m·s)"),
          symbol(String.raw`\sigma`, "sigma", "rad/s"),
          symbol(String.raw`\theta`, "theta", "rad"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \lambda + \zeta\,\Omega_0 &= \zeta\,\Omega_0\,\frac{N}{N_\text{c}}\; e^{z^2}\operatorname{erfc} z \\ z &= \frac{\lambda}{\sqrt 2\,\sigma} \end{aligned}`}
        reads={p("computed.growth")}
        symbols={[
          symbol(String.raw`\lambda`, "lambda", "1/s"),
          symbol(String.raw`\zeta`, "zeta"),
          symbol(String.raw`\Omega_0`, "Omega0", "rad/s"),
          symbol("N", "N"),
          symbol(String.raw`N_\text{c}`, "Nc"),
          symbol(String.raw`\sigma`, "sigma", "rad/s"),
          symbol(String.raw`\operatorname{erfc}`, "erfc"),
        ]}
      />
      <p>{p("computed.chance")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function FootbridgeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SteadyChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.remains_caption")}</figcaption>
      </figure>
      <p>{p("sweet.cause")}</p>
      <Linked text={p("sweet.cure")} exhibit="damper" />
    </>
  );
}
