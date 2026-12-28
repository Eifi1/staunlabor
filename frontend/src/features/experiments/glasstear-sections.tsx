/**
 * The text below the play of the drop that defies the hammer: `GlasstearModel`, `GlasstearComputed`, `GlasstearTrick`.
 *
 * Apart from `glasstear-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glasstear-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { SkinView } from "./glasstear-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.glasstear.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.glasstear.${key}`), symbol };
}

export function GlasstearModel() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.outside_in")}</p>
      <p>{p("model.core")}</p>
      <p>{p("model.flaws")}</p>
      <Equation
        tex={String.raw`\sigma_{\text{max}} = \sigma_0 + \sigma_s`}
        reads={p("model.bears")}
        symbols={[
          symbol(String.raw`\sigma_{\text{max}}`, "max", "MPa"),
          symbol(String.raw`\sigma_0`, "zero", "MPa"),
          symbol(String.raw`\sigma_s`, "s", "MPa"),
        ]}
      />
      <p>{p("model.burst")}</p>
      <Equation
        tex={String.raw`t = \frac{L}{v}`}
        reads={p("model.time")}
        symbols={[symbol("t", "tb", "s"), symbol("L", "L", "m"), symbol("v", "v", "m/s")]}
      />
      <p>{p("model.panes")}</p>
      <p>
        {p("model.link_glassbreak")}{" "}
        <TextLink href={exhibitEntry("glassbreak").path}>{t("experiments.exhibits.glassbreak.title")}</TextLink>
      </p>
    </>
  );
}

export function GlasstearComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.ball")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\partial T}{\partial t} = \frac{\kappa}{r^2}\,\frac{\partial}{\partial r}\!\left(r^2\,\frac{\partial T}{\partial r}\right) \\ -k\,\frac{\partial T}{\partial r} = h\,(T - T_w) \quad (r = R) \end{gathered}`}
        reads={p("computed.heat")}
        symbols={[
          symbol("T", "T", "°C"),
          symbol("t", "t", "s"),
          symbol("r", "r", "m"),
          symbol(String.raw`\kappa`, "kappa", "m²/s"),
          symbol("k", "k", "W/(m·K)"),
          symbol("h", "h", "W/(m²·K)"),
          symbol("T_w", "Tw", "°C"),
          symbol("R", "R", "m"),
        ]}
      />
      <p>{p("computed.freeze")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \sigma_s = 3 \cdot \frac{2}{5}\,\frac{\alpha E}{1 - \nu}\,\Delta T \\ \Delta T = \frac{h R}{2k}\,(T_g - T_w) \end{gathered}`}
        reads={p("computed.slow")}
        symbols={[
          symbol(String.raw`\sigma_s`, "s", "MPa"),
          symbol(String.raw`\alpha`, "alpha", "1/K"),
          symbol("E", "E", "MPa"),
          symbol(String.raw`\nu`, "nu"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("h", "h", "W/(m²·K)"),
          symbol("R", "R", "m"),
          symbol("k", "k", "W/(m·K)"),
          symbol("T_g", "Tg", "°C"),
          symbol("T_w", "Tw", "°C"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function GlasstearTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <SkinView />
        <figcaption className="text-center text-caption text-muted">{p("skin.caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`d = \frac{1}{2}\left(1 - \frac{1}{\sqrt{2}}\right) D \approx 0.146\,D`}
        reads={p("sweet.share")}
        symbols={[symbol("d", "d", "mm"), symbol("D", "D", "mm")]}
      />
      <p>{p("sweet.hammer")}</p>
    </>
  );
}
