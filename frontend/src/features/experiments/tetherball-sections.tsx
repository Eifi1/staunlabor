/**
 * The text below the play of the cord that winds up: `TetherballModel`, `TetherballComputed`, `TetherballTrick`.
 *
 * Apart from `tetherball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tetherball-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { AngleView } from "./tetherball-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.tetherball.${part}.${key}`);
}

/** Round the pole: no work, and what the pull past the middle takes. */
function PoleEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("pole")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P = \vec T\cdot\vec v = 0 \\ \Rightarrow\ v = v_0 \end{gathered}`}
        reads={m("no_work")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "W" },
          { tex: String.raw`\vec T`, meaning: s("T"), unit: "N" },
          { tex: String.raw`\vec v`, meaning: s("vv"), unit: "m/s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}L}{\mathrm{d}t} = -T\,a \\ L = m\,v_0\,\ell \end{gathered}`}
        reads={m("torque")}
        symbols={[
          { tex: "L", meaning: s("L"), unit: "kg·m²/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{m("pole_numbers")}</p>
    </>
  );
}

/** Through the tube: the angular momentum kept, and the hand's work. */
function TubeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("tube")}</p>
      <Equation
        tex={String.raw`\begin{gathered} m\,v\,\ell = m\,v_0\,\ell_0 \\ \Rightarrow\ v = v_0\,\frac{\ell_0}{\ell} \end{gathered}`}
        reads={m("kept")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: String.raw`\ell_0`, meaning: s("l0"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`W = \frac{m\,v_0^2}{2}\left(\frac{\ell_0^2}{\ell^2} - 1\right)`}
        reads={m("work")}
        symbols={[
          { tex: "W", meaning: s("W"), unit: "J" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\ell_0`, meaning: s("l0"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{m("tube_numbers")}</p>
    </>
  );
}

export function TetherballModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <PoleEquations />
      <TubeEquations />
      <p>{m("real")}</p>
      <p>
        {m("platform_link")}{" "}
        <TextLink href={exhibitEntry("platform").path}>{t("experiments.exhibits.platform.title")}</TextLink>
      </p>
    </>
  );
}

export function TetherballComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}\ell}{\mathrm{d}t} = -\frac{a\,v_0}{\ell} \\ \Rightarrow\ \ell = \sqrt{\ell_0^2 - 2\,a\,v_0\,t} \end{gathered}`}
        reads={c("cord")}
        symbols={[
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "v_0", meaning: s("v0"), unit: "m/s" },
          { tex: String.raw`\ell_0`, meaning: s("l0"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \varphi_\mathrm{p} &= \frac{\ell_0 - \ell}{a} \\ \varphi_\mathrm{t} &= \frac{\ell_0}{a}\,\ln\frac{\ell_0}{\ell} \end{aligned}`}
        reads={c("angles")}
        symbols={[
          { tex: String.raw`\varphi_\mathrm{p}`, meaning: s("phip"), unit: "rad" },
          { tex: String.raw`\varphi_\mathrm{t}`, meaning: s("phit"), unit: "rad" },
          { tex: String.raw`\ell_0`, meaning: s("l0"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{c("slant")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function TetherballTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <AngleView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.tetherball.angle.caption")}
        </figcaption>
      </figure>
      <p>{w("across")}</p>
      <p>{w("looks")}</p>
    </>
  );
}
