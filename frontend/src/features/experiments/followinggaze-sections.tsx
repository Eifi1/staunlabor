/**
 * The text below the play of the picture that keeps looking: `FollowinggazeModel`, `FollowinggazeComputed`,
 * `FollowinggazeTrick`.
 *
 * Apart from `followinggaze-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the walking, `followinggaze-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.followinggaze.${part}.${key}`);
}

export function FollowinggazeModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`u = \frac{x\,\cos\theta}{1 - \frac{x}{D}\,\sin\theta}`}
        reads={m("flat")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "mm" },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "D", meaning: s("D"), unit: "mm" },
        ]}
      />
      <p>{m("squeezed")}</p>
      <Equation
        tex={String.raw`e = \frac{2\,u_m - u_l - u_r}{u_r - u_l}`}
        reads={m("share")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: "u_m", meaning: s("um"), unit: "mm" },
          { tex: "u_l, u_r", meaning: s("ulr"), unit: "mm" },
        ]}
      />
      <Equation
        tex={String.raw`u \approx x\,\cos\theta - z\,\sin\theta`}
        reads={m("solid")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "mm" },
          { tex: "x", meaning: s("x"), unit: "mm" },
          { tex: "z", meaning: s("z"), unit: "mm" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("shifted")}</p>
      <Equation
        tex={String.raw`\begin{aligned} b_1 &= g \\ b_2 &= g - \theta \end{aligned}`}
        reads={m("gaze")}
        symbols={[
          { tex: "b_1", meaning: s("b1"), unit: "°" },
          { tex: "b_2", meaning: s("b2"), unit: "°" },
          { tex: "g", meaning: s("g"), unit: "°" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("limit")}</p>
      <p>{m("screen")}</p>
    </>
  );
}

export function FollowinggazeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("face")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \tan k = \frac{a}{n}\,q \\ \sin b = \frac{e\,w\cos k + t\,\sin k}{R} \end{gathered}`}
        reads={c("reading")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "°" },
          { tex: "q", meaning: s("q") },
          { tex: "a", meaning: s("a"), unit: "mm" },
          { tex: "n", meaning: s("n"), unit: "mm" },
          { tex: "b", meaning: s("b"), unit: "°" },
          { tex: "e", meaning: s("e") },
          { tex: "w", meaning: s("w"), unit: "mm" },
          { tex: "t", meaning: s("t"), unit: "mm" },
          { tex: "R", meaning: s("R"), unit: "mm" },
        ]}
      />
      <p>{c("near")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FollowinggazeTrick() {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("solid")}</p>
      <p>{w("lisa")}</p>
      <p>{w("proof")}</p>
      <p>
        {w("mask_link")} <TextLink href={exhibitEntry("mask").path}>{t("experiments.exhibits.mask.title")}</TextLink>
      </p>
    </>
  );
}
