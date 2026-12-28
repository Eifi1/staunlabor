/**
 * The text below the play on the ringing Earth: `RingingearthModel`, `RingingearthComputed`, `RingingearthTrick`. The page holds the state and the
 * play, `ringingearth-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./ringingearth-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.ringingearth.${part}.${key}`);
}

export function RingingearthModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} u &= e^{-\pi f t/Q}\;P_l(\cos\Delta) \\ &\quad\cdot\cos(2\pi f t) \end{aligned}`}
        reads={m("tone")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "Q", meaning: s("Q") },
          { tex: "P_l", meaning: s("Pl") },
          { tex: "l", meaning: s("l") },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "°" },
        ]}
      />
      <p>{m("names")}</p>
      <Equation
        tex={String.raw`P_2(\cos\Delta) = \frac{3\cos^2\!\Delta - 1}{2}`}
        reads={m("football")}
        symbols={[
          { tex: "P_2", meaning: s("P2") },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "°" },
        ]}
      />
      <p>{m("turning")}</p>
      <Equation
        tex={String.raw`T_U = \frac{1}{\delta}`}
        reads={m("round")}
        symbols={[
          { tex: "T_U", meaning: s("TU"), unit: "s" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "Hz" },
        ]}
      />
      <p>{m("pole")}</p>
    </>
  );
}

export function RingingearthComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \cos\Delta &= \sin\beta\,\sin\beta_0 \\ &\quad + \cos\beta\,\cos\beta_0\,\cos(\lambda - \lambda_0) \end{aligned}`}
        reads={c("angle")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "°" },
          { tex: String.raw`\beta,\ \lambda`, meaning: s("place"), unit: "°" },
          { tex: String.raw`\beta_0,\ \lambda_0`, meaning: s("axis"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`t_{1/2} = \frac{Q\,\ln 2}{\pi f}`}
        reads={c("half")}
        symbols={[
          { tex: "t_{1/2}", meaning: s("half"), unit: "s" },
          { tex: "Q", meaning: s("Q") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
        ]}
      />
      <p>{c("data")}</p>
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["churchbell", "quake", "foucault"];

export function RingingearthTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("fading")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("use")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {w(exhibit)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
