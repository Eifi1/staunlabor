/**
 * The text below the play of the bola round a post: `BolasModel`, `BolasComputed`, `BolasTrick`.
 *
 * Apart from `bolas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `bolas-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SplitView } from "./bolas-views";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.bolas.${part}.${key}`);
}

/** The strike: what is left across the cord, and of the energy. */
function StrikeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("strike")}</p>
      <Equation
        tex={String.raw`v_\perp = \omega\,\ell - V\,\sin\varphi`}
        reads={m("across")}
        symbols={[
          { tex: String.raw`v_\perp`, meaning: s("vq"), unit: "m/s" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\frac{E'}{E} = \frac{2\,\omega^2\ell^2 + V^2}{2\,(\omega^2\ell^2 + V^2)}`}
        reads={m("energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "E'", meaning: s("E1"), unit: "J" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
        ]}
      />
    </>
  );
}

/** The winding: ever more laps a second, and how many in all. */
function WindingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("winding")}</p>
      <Equation
        tex={String.raw`n = \frac{|v_\perp|}{2\pi\,s}`}
        reads={m("rate")}
        symbols={[
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: String.raw`v_\perp`, meaning: s("vq"), unit: "m/s" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} N = \frac{\ell - s_1}{2\pi\,a} \\ s_1 = \sqrt{b\,(2a + b)} \end{gathered}`}
        reads={m("turns")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: "s_1", meaning: s("s1"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
        ]}
      />
    </>
  );
}

export function BolasModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <StrikeEquations />
      <WindingEquations />
      <p>{m("real")}</p>
      <p>
        {m("tetherball_link")}{" "}
        <TextLink href={exhibitEntry("tetherball").path}>{t("experiments.exhibits.tetherball.title")}</TextLink>
      </p>
      <p>
        {m("capstan_link")}{" "}
        <TextLink href={exhibitEntry("capstan").path}>{t("experiments.exhibits.capstan.title")}</TextLink>
      </p>
    </>
  );
}

export function BolasComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("slack")}</p>
      <Equation
        tex={String.raw`\begin{gathered} t_1 = \frac{2\,\ell\,|v_\parallel|}{v_\perp^2 + v_\parallel^2} \\ v_\parallel = V\,\cos\varphi \end{gathered}`}
        reads={c("slack_time")}
        symbols={[
          { tex: "t_1", meaning: s("t1"), unit: "s" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: String.raw`v_\parallel`, meaning: s("vl"), unit: "m/s" },
          { tex: String.raw`v_\perp`, meaning: s("vq"), unit: "m/s" },
          { tex: "V", meaning: s("V"), unit: "m/s" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}s}{\mathrm{d}t} = -\frac{a\,|v_\perp|}{s} \\ \Rightarrow\ s = \sqrt{\ell^2 - 2\,a\,|v_\perp|\,t} \end{gathered}`}
        reads={c("cord")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: String.raw`v_\perp`, meaning: s("vq"), unit: "m/s" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function BolasTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SplitView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.bolas.split.caption")}</figcaption>
      </figure>
      <p>{w("cross")}</p>
      <p>{w("faster")}</p>
    </>
  );
}
