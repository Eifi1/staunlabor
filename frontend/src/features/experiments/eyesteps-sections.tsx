/**
 * The text below the play of how chance makes an eye: `EyestepsModel`, `EyestepsComputed`,
 * `EyestepsTrick`.
 *
 * Apart from `eyesteps-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `eyesteps-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { StationsView } from "./eyesteps-views";
import { oddsLog10, route, type Setup } from "./simulate/eyesteps";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.eyesteps.${part}.${key}`, o);
}

/** A sentence that ends in a link to the exhibit beside this one. */
function LinkLine({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

export function EyestepsModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const opening = { tex: "a", meaning: s("a") };
  const depth = { tex: "d", meaning: s("d") };
  const angle = { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "rad" };
  const photons = { tex: "N", meaning: s("N") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a &= \frac{\sin\varphi}{\varphi} \\[1ex] d &= \frac{1 - \cos\varphi}{2\varphi} \end{aligned}`}
        reads={m("cup")}
        symbols={[opening, depth, { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" }]}
      />
      <Equation
        tex={String.raw`\begin{aligned} w &= a\left|1 - \frac{s\,d}{1.275\,a}\right| \\[1ex] \Delta &= 2\arctan\frac{\sqrt{w^2 + c^2}}{2d} \end{aligned}`}
        reads={m("spot")}
        symbols={[
          { tex: "w", meaning: s("w") },
          opening,
          depth,
          { tex: "s", meaning: s("s") },
          { tex: "c", meaning: s("c") },
          angle,
        ]}
      />
      <Equation
        tex={String.raw`N = I\,\frac{\pi}{4}\,a^2 \cdot 2\pi\left(1 - \cos\frac{\Delta}{2}\right)`}
        reads={m("photons")}
        symbols={[photons, { tex: "I", meaning: s("I"), unit: "1/sr" }, opening, angle]}
      />
      <Equation
        tex={String.raw`\begin{aligned} K &= \exp\!\left(-\frac{(\pi\Delta/p)^2}{4\ln 2}\right) \\[1ex] K &= \frac{1}{\sqrt N}\ \Rightarrow\ p = \frac{\pi\,\Delta}{2\sqrt{\ln 2 \cdot \ln\sqrt N}} \end{aligned}`}
        reads={m("finest")}
        symbols={[{ tex: "K", meaning: s("K") }, { tex: "p", meaning: s("p"), unit: "rad" }, angle, photons]}
      />
      <p>{m("rule")}</p>
      <LinkLine text={m("eye")} to="eye" />
    </>
  );
}

export function EyestepsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const response = { tex: "R", meaning: s("R") };
  return (
    <>
      <p>{c("tries")}</p>
      <p>{c("end")}</p>
      <Equation
        tex={String.raw`R = h^2\, i\, V`}
        reads={c("response")}
        symbols={[
          response,
          { tex: "h^2", meaning: s("h2") },
          { tex: "i", meaning: s("i") },
          { tex: "V", meaning: s("V") },
        ]}
      />
      <Equation
        tex={String.raw`n = k\,\frac{\ln 1.01}{\ln(1 + R)}`}
        reads={c("generations")}
        symbols={[{ tex: "n", meaning: s("n") }, { tex: "k", meaning: s("k") }, response]}
      />
      <p>{c("paper")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function EyestepsTrick({ start }: { start: Setup | null }) {
  const locale = useLocale();
  const w = useWords("sweet");
  const steps = start ? route(start).length - 1 : 0;
  return (
    <>
      <p>{w("answer")}</p>
      {start && (
        <>
          <figure className="mx-auto w-full max-w-2xl space-y-1">
            <StationsView setup={start} />
            <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
          </figure>
          <p>
            {w("odds", {
              steps: formatNumber(steps, 0, locale),
              zeros: formatNumber(Math.floor(oddsLog10(start, steps)), 0, locale),
            })}
          </p>
        </>
      )}
      <p>{w("living")}</p>
      <p>{w("peak")}</p>
      <LinkLine text={w("moth")} to="moth" />
    </>
  );
}
