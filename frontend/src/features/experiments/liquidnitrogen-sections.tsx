/**
 * The text below the play of the liquid nitrogen's page: `NitrogenModel`, `NitrogenComputed`, `NitrogenTrick`.
 *
 * Apart from `liquidnitrogen-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `liquidnitrogen-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { VolumeView } from "./liquidnitrogen-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.liquidnitrogen.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.liquidnitrogen.${key}`), symbol };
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

export function NitrogenModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m_N\,L ={}& m\,\Big( c_W\,(T_0 - T_S) \\ &+ S + \int_{T_N}^{T_S} c_E\,dT \Big) \end{aligned}`}
        reads={p("model.heat")}
        symbols={[
          symbol("m_N", "mN", "kg"),
          symbol("L", "L", "J/kg"),
          symbol("m", "m", "kg"),
          symbol("c_W", "cW", "J/(kg·K)"),
          symbol("T_0", "T0", "K"),
          symbol("T_S", "TS", "K"),
          symbol("S", "S", "J/kg"),
          symbol("T_N", "TN", "K"),
          symbol("c_E", "cE", "J/(kg·K)"),
          symbol("T", "T", "K"),
        ]}
      />
      <p>{p("model.film")}</p>
      <p>{p("model.thin")}</p>
      <Linked text={p("model.link_leidenfrost")} exhibit="leidenfrost" />
    </>
  );
}

export function NitrogenComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.flower")}</p>
      <Equation
        tex={String.raw`\begin{gathered} h = C\left(\frac{Z}{N}\right)^{1/4} \\ Z = k^3\varrho_D\,g\,(\varrho_F - \varrho_D) \\ \cdot\,(L + 0.4\,c_D\,\Delta T) \\ N = X\,\mu\,\Delta T \end{gathered}`}
        reads={p("computed.film")}
        symbols={[
          symbol("h", "h", "W/(m²·K)"),
          symbol("C", "C"),
          symbol("Z", "Z"),
          symbol("N", "N"),
          symbol("k", "k", "W/(m·K)"),
          symbol(String.raw`\varrho_D`, "rhoD", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\varrho_F`, "rhoF", "kg/m³"),
          symbol("L", "L", "J/kg"),
          symbol("c_D", "cD", "J/(kg·K)"),
          symbol(String.raw`\Delta T`, "dT", "K"),
          symbol("X", "X", "m"),
          symbol(String.raw`\mu`, "mu", "Pa·s"),
        ]}
      />
      <Equation
        tex={String.raw`\varrho_W\,\frac{V}{A}\,\frac{dQ}{dt} = h\,\Delta T`}
        reads={p("computed.step")}
        symbols={[
          symbol(String.raw`\varrho_W`, "rhoW", "kg/m³"),
          symbol("V/A", "VA", "m"),
          symbol("Q", "Q", "J/kg"),
          symbol("t", "t", "s"),
          symbol("h", "h", "W/(m²·K)"),
          symbol(String.raw`\Delta T`, "dT", "K"),
        ]}
      />
      <Equation
        tex={String.raw`o = 20.95\,\%\cdot e^{-V_G/V_R}`}
        reads={p("computed.oxygen")}
        symbols={[symbol("o", "o", "%"), symbol("V_G", "VG", "m³"), symbol("V_R", "VR", "m³")]}
      />
      <p>{p("computed.danger")}</p>
      <p>{p("computed.measured")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function NitrogenTrick() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Equation
        tex={String.raw`\frac{V_G}{V_F} = \frac{\varrho_F}{\varrho_G}`}
        reads={p("sweet.ratio")}
        symbols={[
          symbol("V_G", "VG", "m³"),
          symbol("V_F", "VF", "m³"),
          symbol(String.raw`\varrho_F`, "rhoF", "kg/m³"),
          symbol(String.raw`\varrho_G`, "rhoG", "kg/m³"),
        ]}
      />
      <p>{p("sweet.halves")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <VolumeView />
        <figcaption className="text-center text-caption text-muted">{p("volume.caption")}</figcaption>
      </figure>
      <p>{p("sweet.wasted")}</p>
      <p>{p("sweet.closed")}</p>
      <Linked text={p("sweet.link_dryice")} exhibit="dryice" />
      <Linked text={p("sweet.link_thermos")} exhibit="thermos" />
    </>
  );
}
