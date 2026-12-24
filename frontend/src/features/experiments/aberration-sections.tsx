/**
 * The text below the play of "The rain that comes from ahead": `AberrationModel`,
 * `AberrationComputed`, `AberrationTrick`.
 *
 * `aberration-page.tsx` holds the state and the play, `aberration-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { YearChart } from "./aberration-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.aberration.${part}.${key}`);
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** From the umbrella to the light. */
function TiltEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\tan\theta = \frac{u}{w}`}
        reads={m("umbrella")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "w", meaning: s("w"), unit: "m/s" },
        ]}
      />
      <Linked text={m("rain_numbers")} exhibit="raindrop" />
      <Equation
        tex={String.raw`\sin\kappa = \frac{v}{c}`}
        reads={m("light")}
        symbols={[
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "″" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "c", meaning: s("c"), unit: "km/s" },
        ]}
      />
      <p>{m("light_numbers")}</p>
    </>
  );
}

/** The ellipse of a year, and the parallax's beside it. */
function EllipseEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const beta = { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" };
  const angle = { tex: "L", meaning: s("L"), unit: "°" };
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} x &= -\kappa\,\cos L \\ y &= -\kappa\,\sin\beta\,\sin L \end{aligned}`}
        reads={m("ellipse")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "″" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "″" },
          beta,
          angle,
        ]}
      />
      <p>{m("ellipse_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} x_p &= p\,\sin L \\ y_p &= -p\,\sin\beta\,\cos L \end{aligned}`}
        reads={m("parallax")}
        symbols={[
          { tex: "x_p, y_p", meaning: s("xyp"), unit: "″" },
          { tex: "p", meaning: s("p"), unit: "″" },
          beta,
          angle,
        ]}
      />
      <Linked text={m("parallax_numbers")} exhibit="parallax" />
    </>
  );
}

export function AberrationModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <TiltEquations />
      <EllipseEquations />
      <p>{m("bradley")}</p>
      <p>{m("proof")}</p>
      <p>{m("picture")}</p>
    </>
  );
}

export function AberrationComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\sin\beta = \cos\varepsilon\,\sin\delta - \sin\varepsilon\,\cos\delta\,\sin\alpha`}
        reads={c("turned")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\alpha, \delta`, meaning: s("catalogue"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`t = \frac{T}{2\pi}\,\frac{v}{c}`}
        reads={c("sunlight")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "min" },
          { tex: "T", meaning: s("T"), unit: "min" },
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: "c", meaning: s("c"), unit: "km/s" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function AberrationTrick() {
  const s = useWords("sweet");
  const { t } = useTranslation();
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <YearChart />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.aberration.chart.caption")}
        </figcaption>
      </figure>
    </>
  );
}
