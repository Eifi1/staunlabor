/**
 * The text below the steady light's play: `FlickerModel`, `FlickerComputed`, `FlickerTrick`. The page holds the state
 * and the play, `flicker-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ThresholdChart } from "./flicker-views";

/** One slow stage, how fast it is, and all of them with the limit they give. */
function EyeEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.flicker.model.${key}`);
  const s = (key: string) => t(`experiments.flicker.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`h(f) = \frac{f_c}{\sqrt{f^2 + f_c^2}}`}
        reads={m("stage")}
        symbols={[
          { tex: "h(f)", meaning: s("h") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f_c", meaning: s("fc"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`f_c = \min\left(4.48\,I^{0.181},\ 18.49\right)`}
        reads={m("corner")}
        symbols={[{ tex: "I", meaning: s("I"), unit: "Td" }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} S(f) = {} & \frac{I \cdot 10^{11.03}}{I + 10^{3.13}} \cdot \frac{1}{(f^2 + f_c^2)^2} \\[4pt] & \cdot \frac{f^2 + (0.2\,f_c)^2}{f^2 + f_c^2} \cdot \frac{1}{f^2 + f_L^2} \end{aligned}`}
        reads={m("all")}
        symbols={[
          { tex: "S(f)", meaning: s("S") },
          { tex: "f_L", meaning: s("fL"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`m_1\,S(f_g) = 1, \qquad m_1 = \tfrac{4}{\pi}\,m`}
        reads={m("limit")}
        symbols={[
          { tex: "f_g", meaning: s("fg"), unit: "Hz" },
          { tex: "m", meaning: s("m") },
          { tex: "m_1", meaning: s("m1") },
        ]}
      />
      <Equation
        tex={String.raw`f_g \approx a + b\,\log_{10} I`}
        reads={m("law")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "Hz" },
          { tex: "b", meaning: s("b"), unit: "Hz" },
        ]}
      />
    </>
  );
}

/** Where to read on: flashes that stop a wheel, and two lights that make a movement. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["strobe", "to_strobe"],
    ["phi", "to_phi"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.flicker.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function FlickerModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.flicker.model.${key}`);
  const s = (key: string) => t(`experiments.flicker.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <EyeEquations />
      <p>{m("real")}</p>
      <Equation
        tex={String.raw`\Delta = \frac{v}{f}`}
        reads={m("jump")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("delta"), unit: "°" },
          { tex: "v", meaning: s("v"), unit: "°/s" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <Neighbours />
    </>
  );
}

export function FlickerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.flicker.computed.${key}`);
  const s = (key: string) => t(`experiments.flicker.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`I = \frac{\pi d^2}{4}\,L\left[1 - \left(\tfrac{d}{9.7}\right)^2 + \left(\tfrac{d}{12.4}\right)^4\right]`}
        reads={c("retina")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "Td" },
          { tex: "L", meaning: s("L"), unit: "cd/m²" },
          { tex: "d", meaning: s("d"), unit: "mm" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FlickerTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.flicker.sweet.${key}`);
  return (
    <>
      <p>{w("stages")}</p>
      <p>{w("light")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ThresholdChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.flicker.trick.caption")}
        </figcaption>
      </figure>
      <p>{w("jump")}</p>
    </>
  );
}
