/**
 * The text below the blood's play: `BloodflowModel`, `BloodflowComputed`, `BloodflowTrick`. The page holds the state and the
 * play, `bloodflow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { OffChart } from "./bloodflow-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const links: [Exhibit, string][] = [
    ["doppler", "to_doppler"],
    ["ultrasound", "to_ultrasound"],
    ["strobe", "to_strobe"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {t(`experiments.bloodflow.model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

/** What pulses can and cannot tell. */
function PulseEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bloodflow.model.${key}`);
  const s = (key: string) => t(`experiments.bloodflow.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \Delta f' = \Delta f - N f_\text{P} \\[4pt] -\tfrac{1}{2} f_\text{P} \le \Delta f' \le \tfrac{1}{2} f_\text{P} \end{gathered}`}
        reads={m("read")}
        symbols={[
          { tex: String.raw`\Delta f'`, meaning: s("read"), unit: "Hz" },
          { tex: String.raw`\Delta f`, meaning: s("shift"), unit: "Hz" },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`f_\text{P}`, meaning: s("rate"), unit: "1/s" },
        ]}
      />
      <p>{m("wheel")}</p>
      <Equation
        tex={String.raw`f_\text{P} \le \frac{c}{2\,d}`}
        reads={m("depth")}
        symbols={[
          { tex: String.raw`f_\text{P}`, meaning: s("rate"), unit: "1/s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`v_\text{max} = \frac{c\,f_\text{P}}{4\,f_0\,|\cos\theta|}`}
        reads={m("fastest")}
        symbols={[
          { tex: String.raw`v_\text{max}`, meaning: s("vmax"), unit: "m/s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`f_\text{P}`, meaning: s("rate"), unit: "1/s" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
    </>
  );
}

export function BloodflowModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.bloodflow.model.${key}`);
  const s = (key: string) => t(`experiments.bloodflow.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\Delta f = \frac{2\,f_0\,v\,\cos\theta}{c}`}
        reads={m("shift")}
        symbols={[
          { tex: String.raw`\Delta f`, meaning: s("shift"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("angle")}</p>
      <p>{m("pulses")}</p>
      <PulseEquations />
      <p>{m("cells")}</p>
      <Neighbours />
    </>
  );
}

export function BloodflowComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bloodflow.computed.${key}`);
  const s = (key: string) => t(`experiments.bloodflow.symbols.${key}`);
  return (
    <>
      <p>{c("beat")}</p>
      <Equation
        tex={String.raw`\begin{aligned} v(t) &= v_\text{s} \\ &\quad + (v_\text{p} - v_\text{s})\,\tfrac{t}{\tau}\,e^{1 - t/\tau} \end{aligned}`}
        reads={c("curve")}
        symbols={[
          { tex: "v(t)", meaning: s("vt"), unit: "m/s" },
          { tex: String.raw`v_\text{s}`, meaning: s("vs"), unit: "m/s" },
          { tex: String.raw`v_\text{p}`, meaning: s("vp"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("closed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BloodflowTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.bloodflow.sweet.${key}`);
  const s = (key: string) => t(`experiments.bloodflow.symbols.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <Equation
        tex={String.raw`v = \frac{c\,\Delta f}{2\,f_0\,\cos\theta}`}
        reads={w("speed")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\Delta f`, meaning: s("shift"), unit: "Hz" },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{w("angle")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <OffChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}
