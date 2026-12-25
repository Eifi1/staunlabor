/**
 * The text below the seismometer's play: `SeismometerModel`, `SeismometerComputed`, `SeismometerTrick`.
 *
 * Apart from `seismometer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `seismometer-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ResponseChart } from "./seismometer-views";

const OMEGA0 = String.raw`\omega_0`;
/** The trick's axis: the floor's period from a tenth of the mass's own to ten times it. */
const SHARES = [0.1, 0.2, 0.5, 1, 2, 5, 10] as const;
const TWO = ["paper", "push"] as const;

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.seismometer.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.seismometer.${key}`), symbol };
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

/** The settled answers: on the paper, of the mass, and the slow floor's acceleration. */
function SettledEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} \frac{Z}{X} &= \frac{r^2}{\sqrt{(1 - r^2)^2 + (2hr)^2}} \\ r &= \frac{T_0}{T} \end{aligned}`}
        reads={p("model.settled")}
        symbols={[
          symbol("Z", "Z", "mm"),
          symbol("X", "X", "mm"),
          symbol("r", "r"),
          symbol("T_0", "T0", "s"),
          symbol("T", "T", "s"),
          symbol("h", "h"),
        ]}
      />
      <Equation
        tex={String.raw`\frac{Y}{X} = \frac{\sqrt{1 + (2hr)^2}}{\sqrt{(1 - r^2)^2 + (2hr)^2}}`}
        reads={p("model.mass")}
        symbols={[symbol("Y", "Y", "mm"), symbol("X", "X", "mm"), symbol("r", "r"), symbol("h", "h")]}
      />
      <Equation
        tex={String.raw`\ddot x \approx \omega_0^2\,z`}
        reads={p("model.slow")}
        symbols={[symbol(String.raw`\ddot x`, "xdd", "m/s²"), symbol(OMEGA0, "omega0", "1/s"), symbol("z", "z", "m")]}
      />
    </>
  );
}

export function SeismometerModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot z + 2h\omega_0\,\dot z + \omega_0^2\,z &= \ddot x \\ \omega_0 &= \frac{2\pi}{T_0} \end{aligned}`}
        reads={p("model.motion")}
        symbols={[
          symbol("z", "z", "m"),
          symbol(String.raw`\ddot x`, "xdd", "m/s²"),
          symbol(OMEGA0, "omega0", "1/s"),
          symbol("T_0", "T0", "s"),
          symbol("h", "h"),
        ]}
      />
      <SettledEquations />
      <p>{p("model.damping")}</p>
      <Equation
        tex={String.raw`q = e^{-\pi h/\sqrt{1 - h^2}}`}
        reads={p("model.swings")}
        symbols={[symbol("q", "q"), symbol("h", "h")]}
      />
      <p>{p("model.real")}</p>
    </>
  );
}

export function SeismometerComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.lines")}</p>
      <Equation
        tex={String.raw`\begin{aligned} z_1 &= E\,\big[(C + h\omega_0 S)\,z_0 + S\,w_0\big] \\ w_1 &= E\,\big[(C - h\omega_0 S)\,w_0 - \omega_0^2 S\,z_0\big] \\ E &= e^{-h\omega_0\tau} \\ C &= \cos(\omega_\mathrm{d}\tau), \quad S = \frac{\sin(\omega_\mathrm{d}\tau)}{\omega_\mathrm{d}} \\ \omega_\mathrm{d} &= \omega_0\sqrt{1 - h^2} \end{aligned}`}
        reads={p("computed.step")}
        symbols={[
          symbol("z_0, z_1", "z01", "mm"),
          symbol("w_0, w_1", "w01", "mm/s"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("E", "E"),
          symbol("C", "C"),
          symbol("S", "S", "s"),
          symbol(OMEGA0, "omega0", "1/s"),
          symbol(String.raw`\omega_\mathrm{d}`, "omegad", "1/s"),
          symbol("h", "h"),
        ]}
      />
      <p>{p("computed.exact")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function SeismometerTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.limit")}</p>
      <p>{p("sweet.two")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
        <ResponseChart
          own_s={1}
          damping={0.7}
          ticks={SHARES}
          most={2}
          curves={TWO}
          now={null}
          words={{ label: p("view_trick"), foot: p("chart.foot_trick") }}
        />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.gate")}</p>
      <Linked text={p("sweet.quake")} exhibit="quake" />
      <Linked text={p("sweet.house")} exhibit="baseisolation" />
    </>
  );
}
