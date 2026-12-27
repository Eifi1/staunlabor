/**
 * The text below the play of the runner on the water: `WaterstriderModel`, `WaterstriderComputed`, `WaterstriderTrick`.
 *
 * Apart from `waterstrider-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `waterstrider-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.waterstrider.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.waterstrider.${key}`), symbol };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function WaterstriderModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`F = 2\,\gamma\,L\,\sin\psi`}
        reads={p("model.force")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
          symbol("L", "L", "m"),
          symbol(String.raw`\psi`, "psi", "°"),
        ]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`h = 2\,\ell\,\sin\frac{\psi}{2}, \qquad \ell = \sqrt{\frac{\gamma}{\varrho\,g}}`}
        reads={p("model.depth")}
        symbols={[
          symbol("h", "h", "m"),
          symbol(String.raw`\ell`, "ell", "m"),
          symbol(String.raw`\psi`, "psi", "°"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <p>{p("model.hollow")}</p>
      <p>{p("model.wetting")}</p>
      <Equation
        tex={String.raw`F_{\max} = \begin{cases} 2\,\gamma\,L\,\sin\theta & \theta < 90^\circ \\ 2\,\gamma\,L & \theta \ge 90^\circ \end{cases}`}
        reads={p("model.most")}
        symbols={[
          symbol(String.raw`F_{\max}`, "Fmax", "N"),
          symbol(String.raw`\theta`, "theta", "°"),
          symbol(String.raw`\gamma`, "gamma", "N/m"),
          symbol("L", "L", "m"),
        ]}
      />
      <p>{p("model.soap")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_tension")} exhibit="tension" />
      <Linked text={p("model.to_soapboat")} exhibit="soapboat" />
    </>
  );
}

export function WaterstriderComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x = X(\psi) - X(\varphi) \\ X(\varphi) = \ell\,\Bigl(\ln\tan\frac{\varphi}{4} + 2\cos\frac{\varphi}{2}\Bigr) \end{gathered}`}
        reads={p("computed.shape")}
        symbols={[
          symbol("x", "x", "m"),
          symbol("X", "X", "m"),
          symbol(String.raw`\varphi`, "phi", "°"),
          symbol(String.raw`\psi`, "psi", "°"),
          symbol(String.raw`\ell`, "ell", "m"),
        ]}
      />
      <p>{p("computed.data")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function WaterstriderTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.edge")}</p>
      <Equation
        tex={String.raw`\frac{F_{\max}}{G} \sim \frac{s}{s^3} = \frac{1}{s^2}`}
        reads={p("sweet.ratio")}
        symbols={[symbol(String.raw`F_{\max}`, "Fmax", "N"), symbol("G", "G", "N"), symbol("s", "s")]}
      />
      <p>{p("sweet.large")}</p>
      <p>{p("sweet.human")}</p>
      <Linked text={p("sweet.to_scaling")} exhibit="scaling" />
    </>
  );
}
