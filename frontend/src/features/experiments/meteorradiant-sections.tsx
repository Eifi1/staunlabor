/**
 * The text below the play of the Perseids' radiant: `MeteorradiantModel`, `MeteorradiantComputed`, `MeteorradiantTrick`.
 *
 * Apart from `meteorradiant-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `meteorradiant-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { BackView, RateChart } from "./meteorradiant-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.meteorradiant.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.meteorradiant.${key}`), symbol };
}

export function MeteorradiantModel() {
  const { t, p, symbol } = useWords();
  const height = symbol("a", "a", "°");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\tan\theta = \frac{b}{s}`}
        reads={p("model.angle")}
        symbols={[symbol(String.raw`\theta`, "theta", "°"), symbol("b", "b", "km"), symbol("s", "s", "km")]}
      />
      <p>{p("model.limit")}</p>
      <p>{p("model.layer")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \sin a ={}& \sin\varphi\,\sin\delta \\ &+ \cos\varphi\,\cos\delta\,\cos h \end{aligned}`}
        reads={p("model.height")}
        symbols={[
          height,
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\delta`, "delta", "°"),
          symbol("h", "h", "°"),
        ]}
      />
      <Equation
        tex={String.raw`N = \mathrm{ZHR}\cdot\frac{\sin a}{r^{\,6.5 - m}}`}
        reads={p("model.rate")}
        symbols={[
          symbol("N", "N", "1/h"),
          symbol(String.raw`\mathrm{ZHR}`, "ZHR", "1/h"),
          height,
          symbol("r", "r"),
          symbol("m", "m"),
        ]}
      />
      <p>{p("model.values")}</p>
      <p>
        {p("model.link_meteor")}{" "}
        <TextLink href={exhibitEntry("meteor").path}>{t("experiments.exhibits.meteor.title")}</TextLink>
      </p>
      <p>
        {p("model.link_startrails")}{" "}
        <TextLink href={exhibitEntry("startrails").path}>{t("experiments.exhibits.startrails.title")}</TextLink>
      </p>
    </>
  );
}

export function MeteorradiantComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.camera")}</p>
      <Equation
        tex={String.raw`x = \frac{d_x}{d_z}, \qquad y = \frac{d_y}{d_z}`}
        reads={p("computed.picture")}
        symbols={[symbol("x, y", "xy"), symbol("d_x, d_y", "dxy", "km"), symbol("d_z", "dz", "km")]}
      />
      <p>{p("computed.spread")}</p>
      <Equation
        tex={String.raw`\begin{aligned} h &= \alpha_\odot + 180^\circ + \omega\,t - \alpha \\ \tan\alpha_\odot &= \tan\lambda\,\cos\varepsilon \end{aligned}`}
        reads={p("computed.clock")}
        symbols={[
          symbol("h", "h", "°"),
          symbol(String.raw`\alpha_\odot`, "sun", "°"),
          symbol(String.raw`\omega`, "omega", "°/h"),
          symbol("t", "t", "h"),
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\lambda`, "lambda", "°"),
          symbol(String.raw`\varepsilon`, "epsilon", "°"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function MeteorradiantTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.rails")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
        <BackView />
        <figcaption className="text-center text-caption text-muted">{p("back.caption")}</figcaption>
      </figure>
      <p>{p("sweet.back")}</p>
      <p>{p("sweet.rate")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
        <RateChart />
        <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
      </figure>
      <p>{p("sweet.sky")}</p>
    </>
  );
}
