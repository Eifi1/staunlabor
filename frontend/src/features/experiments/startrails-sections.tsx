/**
 * The text below the play on the circles round the pole star: `StartrailsModel`, `StartrailsComputed`, `StartrailsTrick`.
 *
 * Apart from `startrails-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `startrails-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LatitudeView } from "./startrails-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.startrails.${part}.${key}`);
}

/** A sentence that ends on another exhibit, its title the link. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The latitude and the star's angle from the celestial equator: in every formula of the horizon. */
function useAngles() {
  const s = useWords("symbols");
  return [
    { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
    { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
  ];
}

/** How far the sky turns, and where that puts a star. */
function TurningEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const angles = useAngles();
  return (
    <>
      <Equation
        tex={String.raw`\theta = \frac{360^\circ}{T}\,t, \qquad \ell = \theta\,\cos\delta`}
        reads={m("turning")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: "T", meaning: s("T"), unit: "h" },
          { tex: "t", meaning: s("t"), unit: "h" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "°" },
          angles[1],
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \sin a ={}& \sin\varphi\,\sin\delta \\ &+ \cos\varphi\,\cos\delta\,\cos h \end{aligned}`}
        reads={m("height")}
        symbols={[{ tex: "a", meaning: s("a"), unit: "°" }, ...angles, { tex: "h", meaning: s("h"), unit: "°" }]}
      />
    </>
  );
}

/** What the horizon cuts off a star's circle, and at which angle. */
function HorizonEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  const angles = useAngles();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} a_{\max} &= 90^\circ - |\varphi - \delta| \\ a_{\min} &= |\varphi + \delta| - 90^\circ \end{aligned}`}
        reads={m("ends")}
        symbols={[
          { tex: String.raw`a_{\max}`, meaning: s("a_max"), unit: "°" },
          { tex: String.raw`a_{\min}`, meaning: s("a_min"), unit: "°" },
          ...angles,
        ]}
      />
      <p>{m("sets")}</p>
      <Equation
        tex={String.raw`\cos h_0 = -\tan\varphi\,\tan\delta`}
        reads={m("rises")}
        symbols={[{ tex: "h_0", meaning: s("h0"), unit: "°" }, ...angles]}
      />
      <Equation
        tex={String.raw`\cos\psi = \frac{\sin|\varphi|}{\cos\delta}`}
        reads={m("steep")}
        symbols={[{ tex: String.raw`\psi`, meaning: s("psi"), unit: "°" }, ...angles]}
      />
      <p>{m("places")}</p>
    </>
  );
}

export function StartrailsModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <TurningEquations />
      <HorizonEquations />
      <p>{m("real")}</p>
      <Linked text={m("foucault")} exhibit="foucault" />
      <Linked text={m("seasons")} exhibit="seasons" />
      <Linked text={m("parallax")} exhibit="parallax" />
    </>
  );
}

export function StartrailsComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`x = \frac{r}{1 + f}, \qquad y = \frac{u}{1 + f}`}
        reads={c("picture")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "y", meaning: s("y") },
          { tex: "f", meaning: s("f") },
          { tex: "r", meaning: s("r") },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function StartrailsTrick() {
  const s = useWords("sweet");
  return (
    <>
      <p>{s("why")}</p>
      <p>{s("latitude")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LatitudeView />
        <figcaption className="text-center text-caption text-muted">{s("caption")}</figcaption>
      </figure>
      <p>{s("polaris")}</p>
      <Linked text={s("precession")} exhibit="precession" />
    </>
  );
}
