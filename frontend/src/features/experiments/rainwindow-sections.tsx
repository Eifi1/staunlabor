/**
 * The text below the play of the drop on the pane: `RainwindowModel`, `RainwindowComputed`, `RainwindowTrick`.
 *
 * Apart from `rainwindow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `rainwindow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { RunChart } from "./rainwindow-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.rainwindow.symbols.${key}`),
    unit,
  });
  const symbols = {
    gamma: symbol(String.raw`\gamma`, "gamma", "N/m"),
    w: symbol("w", "w", "m"),
    front: symbol(String.raw`\theta_\mathrm{a}`, "front", "°"),
    back: symbol(String.raw`\theta_\mathrm{r}`, "back", "°"),
    V: symbol("V", "V", "m³"),
    f: symbol("f", "f"),
    rho: symbol(String.raw`\varrho`, "rho", "kg/m³"),
    g: symbol("g", "g", "m/s²"),
    alpha: symbol(String.raw`\alpha`, "alpha", "°"),
    H: symbol("H", "H", "N"),
    beta: symbol(String.raw`\beta`, "beta"),
    eta: symbol(String.raw`\eta`, "eta", "Pa·s"),
    U: symbol("U", "U", "m/s"),
    s: symbol("s", "s", "m"),
    y: symbol("y", "y", "m"),
  };
  return { p: (key: string) => t(`experiments.rainwindow.${key}`), symbol, symbols };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function RainwindowModel() {
  const { p, symbol, symbols: q } = useWords();
  return (
    <>
      <p>{p("model.edges")}</p>
      <Equation
        tex={String.raw`\begin{gathered} H = k\,\gamma\,w\,(\cos\theta_\mathrm{r} - \cos\theta_\mathrm{a}) \\ k = 24/\pi^3 \end{gathered}`}
        reads={p("model.hold")}
        symbols={[q.H, symbol("k", "k"), q.gamma, q.w, q.front, q.back]}
      />
      <p>{p("model.surfaces")}</p>
      <Equation
        tex={String.raw`\begin{gathered} V = f\,w^3 \\ f = \frac{\pi}{24}\cdot\frac{2 - 3\cos\theta + \cos^3\theta}{\sin^3\theta} \end{gathered}`}
        reads={p("model.cap")}
        symbols={[q.V, q.f, q.w, symbol(String.raw`\theta`, "theta", "°")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \varrho\,g\,V\sin\alpha = H \\ w^2 = \frac{k\,\gamma\,(\cos\theta_\mathrm{r} - \cos\theta_\mathrm{a})}{\varrho\,g\,f\,\sin\alpha} \end{gathered}`}
        reads={p("model.balance")}
        symbols={[q.rho, q.g, q.V, q.alpha, q.H, q.w, symbol("k", "k"), q.gamma, q.front, q.back, q.f]}
      />
      <p>{p("model.sizes")}</p>
      <Equation
        tex={String.raw`F = H + \beta\,w\,\eta\,U`}
        reads={p("model.friction")}
        symbols={[symbol("F", "F", "N"), q.H, q.beta, q.w, q.eta, q.U]}
      />
      <p>{p("model.borrowed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \mathrm{d}V = s\,w\,\mathrm{d}y \\ w^2 = w_0^2 + \frac{2\,s\,y}{3\,f} \end{gathered}`}
        reads={p("model.sweep")}
        symbols={[q.V, q.s, q.w, symbol("w_0", "w0", "m"), q.y, q.f]}
      />
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_coffeering")} exhibit="coffeering" />
    </>
  );
}

export function RainwindowComputed() {
  const { p, symbols: q } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \dot{y} &= U \\ \varrho V\,\dot{U} &= \varrho\,g\,V\sin\alpha - H \\ &\quad - \beta\,w\,\eta\,U - \varrho\,s\,w\,U^2 \end{aligned}`}
        reads={p("computed.motion")}
        symbols={[q.y, q.U, q.rho, q.V, q.g, q.alpha, q.H, q.beta, q.w, q.eta, q.s]}
      />
      <p>{p("computed.solved")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function RainwindowTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.cube")}</p>
      <p>{p("sweet.difference")}</p>
      <p>{p("sweet.snowball")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RunChart />
        <figcaption className="text-center text-caption text-muted">{p("run.caption")}</figcaption>
      </figure>
      <Linked text={p("sweet.to_raindrop")} exhibit="raindrop" />
    </>
  );
}
