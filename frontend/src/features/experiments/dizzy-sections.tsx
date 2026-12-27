/**
 * The text below the swivel chair's play: `DizzyModel`, `DizzyComputed`, `DizzyTrick`. The page holds the state and the
 * play, `dizzy-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { AfterChart } from "./dizzy-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.dizzy.${part}.${key}`);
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

/** The ring of liquid as a pendulum that is braked hard. */
function CanalEquation() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("canal")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot z = {}&-\dot\omega - \frac{z}{T_1 T_2} \\ &- \left(\frac{1}{T_1} + \frac{1}{T_2}\right)\dot z \end{aligned}`}
        reads={m("pendulum")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "°" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/s" },
          { tex: "T_1", meaning: s("T1"), unit: "s" },
          { tex: "T_2", meaning: s("T2"), unit: "s" },
        ]}
      />
      <p>{m("shift")}</p>
    </>
  );
}

/** The feeling: what it follows, how long the false turning lasts, and how far one feels turned. */
function FeelingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("feeling")}</p>
      <Equation
        tex={String.raw`\dot f = \dot\omega - \frac{f}{\tau}`}
        reads={m("follows")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "°/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`t_\text{end} = \tau\,\ln\frac{|f_0|}{f_\text{min}}`}
        reads={m("lasts")}
        symbols={[
          { tex: String.raw`t_\text{end}`, meaning: s("tend"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "f_0", meaning: s("f0"), unit: "°/s" },
          { tex: String.raw`f_\text{min}`, meaning: s("fmin"), unit: "°/s" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi = \tau\,(\omega - f)`}
        reads={m("angle")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "°/s" },
          { tex: "f", meaning: s("f"), unit: "°/s" },
        ]}
      />
    </>
  );
}

export function DizzyModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <CanalEquation />
      <FeelingEquations />
      <p>{m("people")}</p>
      <p>{m("eyes")}</p>
      <Linked text={m("sinking")} exhibit="sinking" />
    </>
  );
}

export function DizzyComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("phases")}</p>
      <Equation
        tex={String.raw`\begin{aligned} f(t) = {}&f_a\,e^{-t/\tau} \\ &+ \dot\omega\,\tau\left(1 - e^{-t/\tau}\right) \end{aligned}`}
        reads={c("phase")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "°/s" },
          { tex: "f_a", meaning: s("fa"), unit: "°/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\dot\omega`, meaning: s("omegadot"), unit: "°/s²" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("liquid")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** What the ear forgets while one turns comes back at the stop: the false turning over the length of the ride. */
export function DizzyTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AfterChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("slowly")}</p>
      <p>{w("spotting")}</p>
    </>
  );
}
