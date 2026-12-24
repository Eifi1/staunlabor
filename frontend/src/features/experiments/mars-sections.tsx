/**
 * The text below the play of the bus to Mars: `MarsModel`, `MarsComputed`, `MarsTrick`.
 *
 * The page (`mars-page.tsx`) holds the state and the play, `mars-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./mars-views";

/** The words of a group of keys, and of the symbols. */
function useWords(group: "model" | "computed") {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.mars.${group}.${key}`),
    s: (key: string) => t(`experiments.mars.symbols.${key}`),
  };
}

/** The sparing ellipse: how long it takes, where Mars has to stand, how often it does. */
function TimetableEquations() {
  const { m, s } = useWords("model");
  const earthLap = { tex: "T_E", meaning: s("TE"), unit: "d" };
  const marsLap = { tex: "T_M", meaning: s("TM"), unit: "d" };
  const flight = { tex: "t", meaning: s("t"), unit: "d" };
  return (
    <>
      <Equation
        tex={String.raw`t = \frac{T_E}{2}\left(\frac{r_1 + r_2}{2\,r_1}\right)^{3/2}`}
        reads={m("flight")}
        symbols={[
          flight,
          earthLap,
          { tex: "r_1", meaning: s("r1"), unit: "km" },
          { tex: "r_2", meaning: s("r2"), unit: "km" },
        ]}
      />
      <p>{m("flight_numbers")}</p>
      <Equation
        tex={String.raw`\alpha = 180^\circ - 360^\circ\,\frac{t}{T_M}`}
        reads={m("lead")}
        symbols={[{ tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" }, flight, marsLap]}
      />
      <p>{m("lead_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1}{S} = \frac{1}{T_E} - \frac{1}{T_M}`}
        reads={m("window")}
        symbols={[{ tex: "S", meaning: s("S"), unit: "d" }, earthLap, marsLap]}
      />
      <p>{m("window_numbers")}</p>
    </>
  );
}

/** What the flight costs, and the way back. */
function PushEquations() {
  const { m, s } = useWords("model");
  const push = { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "km/s" };
  return (
    <>
      <Equation
        tex={String.raw`\Delta v = v_E\left(\sqrt{\frac{2\,r_2}{r_1 + r_2}} - 1\right)`}
        reads={m("push")}
        symbols={[
          push,
          { tex: "v_E", meaning: s("vE"), unit: "km/s" },
          { tex: "r_1", meaning: s("r1"), unit: "km" },
          { tex: "r_2", meaning: s("r2"), unit: "km" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta v_0 = \sqrt{\Delta v^2 + v_f^2} - v_0`}
        reads={m("orbit")}
        symbols={[
          { tex: String.raw`\Delta v_0`, meaning: s("dv0"), unit: "km/s" },
          push,
          { tex: "v_f", meaning: s("vf"), unit: "km/s" },
          { tex: "v_0", meaning: s("v0"), unit: "km/s" },
        ]}
      />
      <p>{m("push_numbers")}</p>
      <Equation
        tex={String.raw`w = S\left(2 - \frac{2\,t}{T_E}\right)`}
        reads={m("wait")}
        symbols={[
          { tex: "w", meaning: s("w"), unit: "d" },
          { tex: "S", meaning: s("S"), unit: "d" },
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "T_E", meaning: s("TE"), unit: "d" },
        ]}
      />
      <p>{m("wait_numbers")}</p>
    </>
  );
}

/** A sentence that leads to another exhibit. */
function Further({ words, exhibit }: { words: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {words} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function MarsModel() {
  const { m } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <TimetableEquations />
      <PushEquations />
      <p>{m("real")}</p>
      <Further words={m("cannon")} exhibit="orbit" />
      <Further words={m("staging")} exhibit="staging" />
      <Further words={m("slingshot")} exhibit="slingshot" />
    </>
  );
}

export function MarsComputed() {
  const { m, s } = useWords("computed");
  const angle = { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" };
  const oval = { tex: "e", meaning: s("e") };
  return (
    <>
      <p>{m("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} e &= \left(1 + \frac{\Delta v}{v_E}\right)^2 - 1 \\ r_2 &= \frac{r_1\,(1 + e)}{1 + e\cos\theta} \end{aligned}`}
        reads={m("ellipse")}
        symbols={[
          oval,
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "km/s" },
          { tex: "v_E", meaning: s("vE"), unit: "km/s" },
          { tex: "r_1", meaning: s("r1"), unit: "km" },
          { tex: "r_2", meaning: s("r2"), unit: "km" },
          angle,
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \tan\frac{E}{2} &= \sqrt{\frac{1 - e}{1 + e}}\,\tan\frac{\theta}{2} \\ t &= \frac{T_E}{2\pi}\,\frac{E - e\sin E}{(1 - e)^{3/2}} \end{aligned}`}
        reads={m("time")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "rad" },
          oval,
          angle,
          { tex: "t", meaning: s("t"), unit: "d" },
          { tex: "T_E", meaning: s("TE"), unit: "d" },
        ]}
      />
      <p>{m("meeting")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function MarsTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.mars.sweet.trick")}</p>
      <p>{t("experiments.mars.sweet.push")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.mars.trick.caption")}</figcaption>
      </figure>
      <p>{t("experiments.mars.sweet.back")}</p>
    </>
  );
}
