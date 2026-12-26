/**
 * The text below the spy hole's play: `DoorviewerModel`, `DoorviewerComputed`, `DoorviewerTrick`.
 *
 * The page holds the state and the play, `doorviewer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SqueezeChart } from "./doorviewer-views";
import { exhibitEntry } from "./exhibits";

/** The words of the model and its symbols. */
function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.doorviewer.model.${key}`),
    s: (key: string) => t(`experiments.doorviewer.symbols.${key}`),
  };
}

/** What a bare hole shows, and how many times two lenses shrink. */
function ShrinkEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\Phi = 2\,\arctan\frac{r}{e + L}`}
        reads={m("hole")}
        symbols={[
          { tex: String.raw`\Phi`, meaning: s("Phi"), unit: "°" },
          { tex: "r", meaning: s("r"), unit: "mm" },
          { tex: "e", meaning: s("e"), unit: "mm" },
          { tex: "L", meaning: s("L"), unit: "mm" },
        ]}
      />
      <p>{m("hole_numbers")}</p>
      <Equation
        tex={String.raw`m = \frac{f_2}{|f_1|}`}
        reads={m("shrink")}
        symbols={[
          { tex: "m", meaning: s("m") },
          { tex: "f_1", meaning: s("f1"), unit: "mm" },
          { tex: "f_2", meaning: s("f2"), unit: "mm" },
        ]}
      />
      <p>{m("shrink_numbers")}</p>
    </>
  );
}

/** What a lens's shape makes of it, and where the light of someone seems to come from. */
function LensEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned}\frac{1}{f} = (n-1)\Bigl(&\frac{1}{R_1}-\frac{1}{R_2}\\&+\frac{(n-1)\,d}{n\,R_1 R_2}\Bigr)\end{aligned}`}
        reads={m("lens")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "mm" },
          { tex: "n", meaning: s("n") },
          { tex: "R_1", meaning: s("R1"), unit: "mm" },
          { tex: "R_2", meaning: s("R2"), unit: "mm" },
          { tex: "d", meaning: s("d"), unit: "mm" },
        ]}
      />
      <p>{m("lens_numbers")}</p>
      <Equation
        tex={String.raw`b \approx m^2\,g, \qquad b' \approx \frac{g}{m^2}`}
        reads={m("focus")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: "b'", meaning: s("b2"), unit: "m" },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("focus_numbers")}</p>
    </>
  );
}

export function DoorviewerModel() {
  const { t } = useTranslation();
  const { m, s } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <ShrinkEquations />
      <LensEquations />
      <Equation
        tex={String.raw`\sin\theta_{\mathrm{c}} = \frac{1}{n}`}
        reads={m("edge")}
        symbols={[
          { tex: String.raw`\theta_{\mathrm{c}}`, meaning: s("thetaC"), unit: "°" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("edge_numbers")}</p>
      <p>{m("outside")}</p>
      <p>{m("real")}</p>
      <p>
        {m("window")} <TextLink href={exhibitEntry("window").path}>{t("experiments.exhibits.window.title")}</TextLink>
      </p>
      <p>
        {m("telescope")}{" "}
        <TextLink href={exhibitEntry("telescope").path}>{t("experiments.exhibits.telescope.title")}</TextLink>
      </p>
    </>
  );
}

export function DoorviewerComputed() {
  const { t } = useTranslation();
  const { s } = useWords();
  const c = (key: string) => t(`experiments.doorviewer.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`n_1\,\sin\theta_1 = n_2\,\sin\theta_2`}
        reads={c("snell")}
        symbols={[
          { tex: "n_1", meaning: s("n1") },
          { tex: "n_2", meaning: s("n2") },
          { tex: String.raw`\theta_1`, meaning: s("theta1"), unit: "°" },
          { tex: String.raw`\theta_2`, meaning: s("theta2"), unit: "°" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DoorviewerTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.doorviewer.sweet.trick")}</p>
      <p>{t("experiments.doorviewer.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SqueezeChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.doorviewer.chart.caption")}
        </figcaption>
      </figure>
    </>
  );
}
