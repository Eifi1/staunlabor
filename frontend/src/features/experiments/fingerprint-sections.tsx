/**
 * The text below the play of the finger made of points: `FingerprintModel`, `FingerprintComputed`, `FingerprintTrick`.
 *
 * Apart from `fingerprint-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `fingerprint-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { FingerprintRequest } from "@/shared/types/experiments";
import { exhibitEntry } from "./exhibits";
import { StrangersChart } from "./fingerprint-views";
import { fixedChances, scores, TRIES } from "./simulate/fingerprint";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.fingerprint.${part}.${key}`);
}

export function FingerprintModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \psi = \frac{2\pi\,d}{w} + \sum_n p_n\,\alpha_n \\ \tan\alpha_n = \frac{y - y_n}{x - x_n} \end{gathered}`}
        reads={m("lines")}
        symbols={[
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "rad" },
          { tex: "d", meaning: s("d"), unit: "mm" },
          { tex: "w", meaning: s("w"), unit: "mm" },
          { tex: "p_n", meaning: s("pn") },
          { tex: String.raw`\alpha_n`, meaning: s("alpha"), unit: "rad" },
          { tex: "x, y", meaning: s("xy"), unit: "mm" },
          { tex: "x_n, y_n", meaning: s("xyn"), unit: "mm" },
        ]}
      />
      <p>{m("tolerance")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sqrt{\Delta x^2 + \Delta y^2} \le r_0 \\ |\Delta\theta| \le \theta_0 \end{gathered}`}
        reads={m("agree")}
        symbols={[
          { tex: String.raw`\Delta x, \Delta y`, meaning: s("dxy"), unit: "mm" },
          { tex: String.raw`\Delta\theta`, meaning: s("dtheta"), unit: "°" },
          { tex: "r_0", meaning: s("r0"), unit: "mm" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
        ]}
      />
      <p>{m("chance")}</p>
      <Equation
        tex={String.raw`\begin{gathered} P(q) = \sum_{\rho \ge q} A_\rho\,B_\rho \\ A_\rho = \binom{m}{\rho}\binom{M-m}{n-\rho}\Big/\binom{M}{n} \\ B_\rho = \binom{\rho}{q}\,l^{\,q}\,(1-l)^{\rho-q} \end{gathered}`}
        reads={m("once")}
        symbols={[
          { tex: "P(q)", meaning: s("P") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: String.raw`A_\rho`, meaning: s("A") },
          { tex: String.raw`B_\rho`, meaning: s("B") },
          { tex: "M", meaning: s("M") },
          { tex: "m, n", meaning: s("mn") },
          { tex: "l", meaning: s("l") },
        ]}
      />
      <p>{m("study")}</p>
      <p>{m("phone")}</p>
      <p>{m("police")}</p>
      <p>
        {m("touch_link")} <TextLink href={exhibitEntry("touch").path}>{t("experiments.exhibits.touch.title")}</TextLink>
      </p>
      <p>
        {m("birthday_link")}{" "}
        <TextLink href={exhibitEntry("birthday").path}>{t("experiments.exhibits.birthday.title")}</TextLink>
      </p>
    </>
  );
}

export function FingerprintComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("fingers")}</p>
      <p>{c("place")}</p>
      <Equation
        tex={String.raw`N = \max_{\varphi,\,\vec v}\ \sum_{i=1}^{36} a_i(\varphi, \vec v)`}
        reads={c("best")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\vec v`, meaning: s("v"), unit: "mm" },
          { tex: "a_i", meaning: s("a") },
        ]}
      />
      <p>{c("fit")}</p>
      <p>{c("picked")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** `start` is the page's, once the defaults are there: the chart is drawn from its fingers, whatever the play is set to. */
export function FingerprintTrick({ start }: { start: FingerprintRequest | undefined }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("twelve")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <StrangersChart fixed={fixedChances(start.read)} strangers={scores(start, true, TRIES)} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("choice")}</p>
    </>
  );
}
