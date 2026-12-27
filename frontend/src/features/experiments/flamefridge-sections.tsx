/**
 * The text below the play of the fridge without a motor: `FlamefridgeModel`, `FlamefridgeComputed`, `FlamefridgeTrick`.
 *
 * Apart from `flamefridge-page.tsx` (the size limits): the page holds the state and the play, `flamefridge-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MinibarBars } from "./flamefridge-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.flamefridge.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.flamefridge.${key}`), symbol };
}

/** A sentence and the exhibit it leads to. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function FlamefridgeModel() {
  const { p, symbol } = useWords();
  const flame = symbol(String.raw`\dot Q_g`, "Qg", "W");
  const drawn = symbol(String.raw`\dot Q_e`, "Qe", "W");
  const temperatures = [symbol("T_g", "Tg", "K"), symbol("T_o", "To", "K"), symbol("T_e", "Te", "K")];
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\dot Q_o = \dot Q_g + \dot Q_e`}
        reads={p("model.balance")}
        symbols={[symbol(String.raw`\dot Q_o`, "Qo", "W"), flame, drawn]}
      />
      <Equation
        tex={String.raw`\dot W = \Big(1 - \frac{T_o}{T_g}\Big)\,\dot Q_g`}
        reads={p("model.engine")}
        symbols={[symbol(String.raw`\dot W`, "W", "W"), temperatures[1], temperatures[0], flame]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \zeta_{\max} &= \frac{\dot Q_e}{\dot Q_g} \\ &= \Big(1 - \frac{T_o}{T_g}\Big)\,\frac{T_e}{T_o - T_e} \end{aligned}`}
        reads={p("model.limit")}
        symbols={[symbol(String.raw`\zeta_{\max}`, "zetamax"), drawn, flame, ...temperatures]}
      />
      <Equation
        tex={String.raw`\zeta = g\,\zeta_{\max}`}
        reads={p("model.share")}
        symbols={[symbol(String.raw`\zeta`, "zeta"), symbol("g", "g"), symbol(String.raw`\zeta_{\max}`, "zetamax")]}
      />
      <p>{p("model.measured")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function FlamefridgeComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\begin{aligned} p &= p_s(T_o + \Delta T) \\ p_{\mathrm{H}_2} &= p - p_s(T_e) \end{aligned}`}
        reads={p("computed.pressure")}
        symbols={[
          symbol("p", "p", "bar"),
          symbol("p_s", "ps", "bar"),
          symbol(String.raw`p_{\mathrm{H}_2}`, "pH", "bar"),
          symbol("T_o", "To", "K"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("T_e", "Te", "K"),
        ]}
      />
      <Equation
        tex={String.raw`\dot m = \frac{\dot Q_e}{q}`}
        reads={p("computed.ammonia")}
        symbols={[
          symbol(String.raw`\dot m`, "m", "g/s"),
          symbol(String.raw`\dot Q_e`, "Qe", "W"),
          symbol("q", "q", "J/g"),
        ]}
      />
      <Equation
        tex={String.raw`\dot S = \frac{\dot Q_o}{T_o} - \frac{\dot Q_g}{T_g} - \frac{\dot Q_e}{T_e} \ge 0`}
        reads={p("computed.entropy")}
        symbols={[
          symbol(String.raw`\dot S`, "S", "W/K"),
          symbol(String.raw`\dot Q_o`, "Qo", "W"),
          symbol(String.raw`\dot Q_g`, "Qg", "W"),
          symbol(String.raw`\dot Q_e`, "Qe", "W"),
          symbol("T_o", "To", "K"),
          symbol("T_g", "Tg", "K"),
          symbol("T_e", "Te", "K"),
        ]}
      />
    </>
  );
}

export function FlamefridgeTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.pump")}</p>
      <p>{p("sweet.more")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <MinibarBars />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.silence")}</p>
      <Linked text={p("sweet.heatpump")} exhibit="heatpump" />
      <Linked text={p("sweet.fridgeopen")} exhibit="fridgeopen" />
    </>
  );
}
