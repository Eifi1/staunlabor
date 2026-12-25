/**
 * The text below the play of the voice between the speakers: `StereoModel`, `StereoComputed`, `StereoTrick`.
 *
 * Apart from `stereo-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `stereo-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import type { Stereo } from "./simulate/stereo";
import { LevelChart, TrickView } from "./stereo-views";

/** The words of one part of the page, and those of its symbols. */
function useWords(part: "model" | "computed" | "sweet") {
  const { t } = useTranslation();
  return {
    t,
    m: (key: string) => t(`experiments.stereo.${part}.${key}`),
    s: (key: string) => t(`experiments.stereo.symbols.${key}`),
  };
}

/** What the seat adds, and where both differences put the voice. */
function PlaceEquations() {
  const { m, s } = useWords("model");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \Delta t &= \Delta t_0 + \frac{d_L - d_R}{c} \\[4pt] \Delta L &= \Delta L_0 + 20\,\lg\frac{d_L}{d_R} \end{aligned}`}
        reads={m("seat")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("Dt"), unit: "ms" },
          { tex: String.raw`\Delta L`, meaning: s("DL"), unit: "dB" },
          { tex: String.raw`\Delta t_0,\ \Delta L_0`, meaning: s("set"), unit: "ms, dB" },
          { tex: String.raw`d_L,\ d_R`, meaning: s("d"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <p>{m("seat_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A = Z_L\,\Delta L + Z_t\,\Delta t \\ Z_L = 7.5\ \tfrac{\%}{\text{dB}}, \quad Z_t = 130\ \tfrac{\%}{\text{ms}} \end{gathered}`}
        reads={m("shift")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "%" },
          { tex: "Z_L", meaning: s("ZL"), unit: "%/dB" },
          { tex: "Z_t", meaning: s("Zt"), unit: "%/ms" },
        ]}
      />
      <p>{m("shift_note")}</p>
      <p>{m("first")}</p>
    </>
  );
}

export function StereoModel({ start }: { start: Stereo | null }) {
  const { t, m, s } = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PlaceEquations />
      <p>{m("law_intro")}</p>
      <Equation
        tex={String.raw`\frac{\tan\varphi}{\tan\varphi_0} = \frac{g_R - g_L}{g_R + g_L}`}
        reads={m("law")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\varphi_0`, meaning: s("phi0"), unit: "°" },
          { tex: String.raw`g_L,\ g_R`, meaning: s("g") },
        ]}
      />
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <LevelChart room={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.stereo.levels.caption")}
          </figcaption>
        </figure>
      )}
      <p>{m("law_numbers")}</p>
      <p>
        {m("to_locate")}{" "}
        <TextLink href={exhibitEntry("locate").path}>{t("experiments.exhibits.locate.title")}</TextLink>
      </p>
    </>
  );
}

export function StereoComputed() {
  const { m, s } = useWords("computed");
  return (
    <>
      <p>{m("steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p_R &= g_R\cos\omega(t + \tau) \\ &\quad + g_L\cos\omega(t - \tau) \\[4pt] p_L &= g_R\cos\omega(t - \tau) \\ &\quad + g_L\cos\omega(t + \tau) \end{aligned}`}
        reads={m("sum")}
        symbols={[
          { tex: String.raw`p_L,\ p_R`, meaning: s("p") },
          { tex: String.raw`g_L,\ g_R`, meaning: s("g") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "rad/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} T = \frac{2}{\omega}\arctan\!\left(q\,\tan\omega\tau\right) \\[4pt] q = \frac{g_R - g_L}{g_R + g_L} \end{gathered}`}
        reads={m("late")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "q", meaning: s("q") },
        ]}
      />
      <p>{m("low")}</p>
      <p>{m("left_out")}</p>
    </>
  );
}

export function StereoTrick() {
  const { t, m } = useWords("sweet");
  return (
    <>
      <p>{m("answer")}</p>
      <p>{m("ears")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.stereo.trick.caption")}</figcaption>
      </figure>
      <p>{m("numbers")}</p>
    </>
  );
}
