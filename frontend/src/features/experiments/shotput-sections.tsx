/**
 * The text below the play of the shot put: `ShotputModel`, `ShotputComputed`, `ShotputTrick`.
 *
 * Apart from `shotput-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `shotput-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { MenChart } from "./shotput-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.shotput.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.shotput.${key}`), symbol };
}

const THETA = String.raw`\theta`;
const START = String.raw`v_\mathrm{i}`;
const SHOULDER = String.raw`h_\mathrm{s}`;
const LEVEL = String.raw`F_0`;
const NET = String.raw`F_\mathrm{n}`;

export function ShotputModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["longjump", "to_longjump"],
    ["freethrow", "to_freethrow"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} d = \frac{v_x}{g}\left(v_y + \sqrt{v_y^2 + 2\,g\,h}\right) \\ v_x = v\cos\theta, \quad v_y = v\sin\theta \end{gathered}`}
        reads={p("model.flight")}
        symbols={[
          symbol("d", "d", "m"),
          symbol("v", "v", "m/s"),
          symbol(THETA, "theta", "°"),
          symbol("v_x", "vx", "m/s"),
          symbol("v_y", "vy", "m/s"),
          symbol("h", "h", "m"),
          symbol("g", "g", "m/s²"),
        ]}
      />
      <Equation
        tex={String.raw`h = ${SHOULDER} + a\sin\theta - r`}
        reads={p("model.height")}
        symbols={[
          symbol("h", "h", "m"),
          symbol(SHOULDER, "hs", "m"),
          symbol("a", "a", "m"),
          symbol(THETA, "theta", "°"),
          symbol("r", "r", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} ${NET} &= \sqrt{F^2 - (m g\cos\theta)^2} \\ &\quad - m g\sin\theta \\ v &= \sqrt{${START}^2 + 2\,${NET}\,l/m} \end{aligned}`}
        reads={p("model.push")}
        symbols={[
          symbol(NET, "net", "N"),
          symbol("F", "F", "N"),
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol(THETA, "theta", "°"),
          symbol("v", "v", "m/s"),
          symbol(START, "vi", "m/s"),
          symbol("l", "l", "m"),
        ]}
      />
      <Equation
        tex={String.raw`F = ${LEVEL} - b\,\theta`}
        reads={p("model.body")}
        symbols={[
          symbol("F", "F", "N"),
          symbol(LEVEL, "F0", "N"),
          symbol("b", "b", "N/°"),
          symbol(THETA, "theta", "°"),
        ]}
      />
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function ShotputComputed() {
  const { p } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <p>{p("computed.parts")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.sure")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function ShotputTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.height")}</p>
      <p>{p("sweet.weight")}</p>
      <p>{p("sweet.body")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MenChart />
        <figcaption className="text-center text-caption text-muted">{p("men.caption")}</figcaption>
      </figure>
      <p>{p("sweet.men")}</p>
      <p>{p("sweet.speed")}</p>
    </>
  );
}
