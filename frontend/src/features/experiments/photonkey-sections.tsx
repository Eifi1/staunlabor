/**
 * The text below the play of the key in single photons: `PhotonkeyModel`, `PhotonkeyComputed`,
 * `PhotonkeyTrick`.
 *
 * Apart from `photonkey-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `photonkey-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ErrorChart, KeyChart } from "./photonkey-views";

/** The symbols' words. */
function useSymbols() {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.photonkey.symbols.${key}`);
}

export function PhotonkeyModel() {
  const { t } = useTranslation();
  const s = useSymbols();
  const m = (key: string) => t(`experiments.photonkey.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P = \cos^2(\alpha - \beta)`}
        reads={m("pass")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
        ]}
      />
      <p>{m("sift")}</p>
      <Equation
        tex={String.raw`e = \frac{1}{2}\left(\frac{\sin^2 2\varphi}{2} + \frac{\cos^2 2\varphi}{2}\right) = \frac{1}{4}`}
        reads={m("quarter")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`U = \left(\frac{3}{4}\right)^n`}
        reads={m("unseen")}
        symbols={[
          { tex: "U", meaning: s("U") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("unseen_numbers")}</p>
      <p>{m("noise")}</p>
      <Equation
        tex={String.raw`r = 1 - 2\,h(e)\,,\qquad h(e) = -e\log_2 e - (1 - e)\log_2(1 - e)`}
        reads={m("left")}
        symbols={[
          { tex: "r", meaning: s("r") },
          { tex: "h", meaning: s("h") },
          { tex: "e", meaning: s("e") },
        ]}
      />
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <KeyChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.photonkey.left.caption")}
        </figcaption>
      </figure>
      <p>{m("fibre")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function PhotonkeyComputed() {
  const { t } = useTranslation();
  const s = useSymbols();
  const c = (key: string) => t(`experiments.photonkey.computed.${key}`);
  return (
    <>
      <p>{c("draws")}</p>
      <Equation
        tex={String.raw`e = q\,(1 - f) + f\,(1 - q)\,,\qquad q = \frac{p}{4}`}
        reads={c("both")}
        symbols={[
          { tex: "e", meaning: s("e") },
          { tex: "q", meaning: s("q") },
          { tex: "f", meaning: s("f") },
          { tex: "p", meaning: s("p") },
        ]}
      />
      <p>{c("first")}</p>
      <p>{c("left_out")}</p>
      <p>{c("genuine")}</p>
    </>
  );
}

export function PhotonkeyTrick() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.photonkey.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("between")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ErrorChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.photonkey.errors.caption")}
        </figcaption>
      </figure>
      <p>{w("price")}</p>
    </>
  );
}
