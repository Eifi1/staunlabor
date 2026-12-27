/**
 * The text below the play of the ring with two gaps: `SquidModel`, `SquidComputed`, `SquidTrick`.
 *
 * Apart from `squid-page.tsx` (the size limits): the page holds the state and the play, `squid-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { MILLIONTH_NT, type Ring } from "./simulate/squid";
import { VoltageChart } from "./squid-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.squid.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.squid.${key}`), symbol };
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

export function SquidModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`I = I_0\,\sin\varphi`}
        reads={p("model.gap")}
        symbols={[symbol("I", "Igap", "A"), symbol("I_0", "I0", "A"), symbol(String.raw`\varphi`, "phi", "rad")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} \varphi_l - \varphi_r &= 2\pi\,\frac{\Phi}{\Phi_0} \\ \Phi = B\,A, \quad \Phi_0 &= \frac{h}{2e} \end{aligned}`}
        reads={p("model.loop")}
        symbols={[
          symbol(String.raw`\varphi_l`, "phil", "rad"),
          symbol(String.raw`\varphi_r`, "phir", "rad"),
          symbol(String.raw`\Phi`, "Phi", "Wb"),
          symbol(String.raw`\Phi_0`, "Phi0", "Wb"),
          symbol("B", "B", "T"),
          symbol("A", "A", "m²"),
          symbol("h", "h", "J·s"),
          symbol("e", "e", "C"),
        ]}
      />
      <Equation
        tex={String.raw`I_c = 2\,I_0\,\left|\cos\frac{\pi\,\Phi}{\Phi_0}\right|`}
        reads={p("model.sum")}
        symbols={[
          symbol("I_c", "Ic", "A"),
          symbol("I_0", "I0", "A"),
          symbol(String.raw`\Phi`, "Phi", "Wb"),
          symbol(String.raw`\Phi_0`, "Phi0", "Wb"),
        ]}
      />
      <Equation
        tex={String.raw`V = \frac{R}{2}\,\sqrt{I^2 - I_c^2} \quad (I > I_c)`}
        reads={p("model.voltage")}
        symbols={[symbol("V", "V", "V"), symbol("R", "R", "Ω"), symbol("I", "I", "A"), symbol("I_c", "Ic", "A")]}
      />
      <Equation
        tex={String.raw`f = \frac{V}{\Phi_0} = \frac{2e}{h}\,V`}
        reads={p("model.frequency")}
        symbols={[
          symbol("f", "f", "Hz"),
          symbol("V", "V", "V"),
          symbol(String.raw`\Phi_0`, "Phi0", "Wb"),
          symbol("e", "e", "C"),
          symbol("h", "h", "J·s"),
        ]}
      />
      <p>{p("model.real")}</p>
      <p>{p("model.left_out")}</p>
    </>
  );
}

export function SquidComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`\frac{d\varphi}{dt} = \frac{2\pi}{\Phi_0}\,\frac{R}{2}\,\big(I - I_c\,\sin\varphi\big)`}
        reads={p("computed.phase")}
        symbols={[
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol("t", "t", "s"),
          symbol(String.raw`\Phi_0`, "Phi0", "Wb"),
          symbol("R", "R", "Ω"),
          symbol("I", "I", "A"),
          symbol("I_c", "Ic", "A"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} I_{l,r} &= \frac{I}{2} \pm J \\ J &= I_0\,\cos\varphi\,\sin\frac{\pi\,\Phi}{\Phi_0} \end{aligned}`}
        reads={p("computed.circling")}
        symbols={[
          symbol("I_{l,r}", "Ilr", "A"),
          symbol("I", "I", "A"),
          symbol("J", "J", "A"),
          symbol("I_0", "I0", "A"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\Phi`, "Phi", "Wb"),
          symbol(String.raw`\Phi_0`, "Phi0", "Wb"),
        ]}
      />
    </>
  );
}

/** The trick's ring: as much current as both gaps carry together, on the steep part of the curve. */
const TRICK: Ring = { field_nt: 0.5, area_mm2: 1, bias_ua: 20 };

export function SquidTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <VoltageChart ring={TRICK} label={p("view_trick")} to={1} next={TRICK.field_nt + MILLIONTH_NT} />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.beyond")}</p>
      <p>{p("sweet.catch")}</p>
      <Linked text={p("sweet.superconductor")} exhibit="superconductor" />
      <Linked text={p("sweet.tunnel")} exhibit="tunnel" />
    </>
  );
}
