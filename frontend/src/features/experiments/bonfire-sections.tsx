/**
 * The text below the bonfire's play: `BonfireModel`, `BonfireComputed`, `BonfireTrick`.
 *
 * Apart from `bonfire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `bonfire-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { RoundChart } from "./bonfire-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/bonfire";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.bonfire.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.bonfire.${key}`), symbol };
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

/** What the fire sends out, and how much of it meets a piece of skin. */
function GainEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} L &= -1.02\,D + 0.0148\,Q^{2/5} \\ E &= \frac{\chi\,Q}{\pi D L + \pi D^2/4} \end{aligned}`}
        reads={p("model.flame")}
        symbols={[
          symbol("L", "L", "m"),
          symbol("D", "D", "m"),
          symbol("Q", "Q", "W"),
          symbol("E", "E", "W/m²"),
          symbol(String.raw`\chi`, "chi"),
        ]}
      />
      <p>{p("model.flame_numbers")}</p>
      <Equation
        tex={String.raw`q = F\,E, \qquad F = \frac{1}{\pi}\int_{\Omega}\cos\beta\,\mathrm{d}\omega`}
        reads={p("model.view")}
        symbols={[
          symbol("q", "q", "W/m²"),
          symbol("F", "F"),
          symbol("E", "E", "W/m²"),
          symbol(String.raw`\Omega`, "Omega", "sr"),
          symbol(String.raw`\omega`, "omega", "sr"),
          symbol(String.raw`\beta`, "beta", "rad"),
        ]}
      />
      <p>{p("model.view_numbers")}</p>
    </>
  );
}

/** What the skin loses, and the balance of each side. */
function LossEquations() {
  const { p, symbol } = useWords();
  const loss = symbol("V", "V", "W/m²");
  const skin = symbol(String.raw`\varepsilon`, "eps");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} V ={}& h\,(T_H - T_L) \\ &+ \varepsilon\,\sigma\,(T_H^4 - T_L^4) \end{aligned}`}
        reads={p("model.loss")}
        symbols={[
          loss,
          symbol("h", "h", "W/(m²·K)"),
          symbol("T_H", "TH", "K"),
          symbol("T_L", "TL", "K"),
          skin,
          symbol(String.raw`\sigma`, "sigma", "W/(m²·K⁴)"),
        ]}
      />
      <p>{p("model.loss_numbers")}</p>
      <Equation
        tex={String.raw`B(\varphi) = \varepsilon\,q(\varphi) - V`}
        reads={p("model.balance")}
        symbols={[
          symbol("B", "B", "W/m²"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          skin,
          symbol(String.raw`q(\varphi)`, "qphi", "W/m²"),
          loss,
        ]}
      />
      <p>{p("model.balance_numbers")}</p>
    </>
  );
}

export function BonfireModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <GainEquations />
      <LossEquations />
      <p>{p("model.real")}</p>
      <Linked text={p("model.link_chill")} exhibit="chill" />
      <Linked text={p("model.link_thermos")} exhibit="thermos" />
    </>
  );
}

export function BonfireComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.how")}</p>
      <Equation
        tex={String.raw`\begin{gathered} F = \frac{1}{\pi}\int \big(c(\theta_o) + c(\theta_u)\big) \\ {} \cdot \cos(\psi - \varphi)\,\mathrm{d}\psi \\ c(\theta) = \tfrac{1}{2}\theta + \tfrac{1}{4}\sin 2\theta \end{gathered}`}
        reads={p("computed.sum")}
        symbols={[
          symbol("F", "F"),
          symbol(String.raw`\psi`, "psi", "rad"),
          symbol(String.raw`\varphi`, "phi", "rad"),
          symbol(String.raw`\theta_o`, "thetao", "rad"),
          symbol(String.raw`\theta_u`, "thetau", "rad"),
          symbol("c", "c", "rad"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function BonfireTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const f = useMemo(() => (setup ? figures(setup) : null), [setup]);
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <p>{p("sweet.air")}</p>
      {setup && f && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <RoundChart setup={setup} f={f} />
          <figcaption className="text-center text-caption text-muted">{p("chart.round_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.side")}</p>
      <p>{p("sweet.way")}</p>
      <p>{p("sweet.turn")}</p>
      <Linked text={p("sweet.link_hotspot")} exhibit="hotspot" />
    </>
  );
}
