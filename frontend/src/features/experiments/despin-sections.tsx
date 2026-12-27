/**
 * The text below the play of the two weights that stop a satellite: `DespinModel`, `DespinComputed`, `DespinTrick`.
 *
 * Apart from `despin-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `despin-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { CordChart } from "./despin-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/despin";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.despin.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.despin.${key}`), symbol };
}

/** The satellite, the weights and the cords, which every equation here has. */
function useParts() {
  const { symbol } = useWords();
  return [
    symbol("I", "I", "kg·m²"),
    symbol("m", "m", "kg"),
    symbol("a", "a", "m"),
    symbol(String.raw`\ell`, "ell", "m"),
    symbol(String.raw`\omega_0`, "omega0", "rad/s"),
  ];
}

export function DespinModel() {
  const { t, p, symbol } = useWords();
  const [inertia, mass, radius, cord, start] = useParts();
  const reach = symbol(String.raw`\lambda`, "lambda", "m");
  const links = [
    ["platform", "to_platform"],
    ["reactionwheel", "to_reactionwheel"],
    ["explorer", "to_explorer"],
  ] as const;
  return (
    <>
      <p>{p("model.kept")}</p>
      <Equation
        tex={String.raw`\begin{aligned} I\,\omega + m\,v\,(\ell + a) &= (I + m a^2)\,\omega_0 \\ I\,\omega^2 + m\,v^2 &= (I + m a^2)\,\omega_0^2 \end{aligned}`}
        reads={p("model.both")}
        symbols={[
          inertia,
          mass,
          radius,
          cord,
          start,
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("v", "v", "m/s"),
        ]}
      />
      <p>{p("model.still")}</p>
      <Equation
        tex={String.raw`\begin{gathered} (\ell + a)^2 = \frac{I}{m} + a^2 = \lambda^2 \\ \ell = \lambda - a \end{gathered}`}
        reads={p("model.cord")}
        symbols={[cord, radius, inertia, mass, reach]}
      />
      <p>{p("model.numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \omega = \omega_0\,\frac{1 - l^2/\lambda^2}{1 + l^2/\lambda^2} \\ l = a\,\omega_0\,t \end{gathered}`}
        reads={p("model.unwinding")}
        symbols={[
          symbol(String.raw`\omega`, "omega", "rad/s"),
          start,
          symbol("l", "l", "m"),
          reach,
          radius,
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("model.last")}</p>
      <p>{p("model.dawn")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function DespinComputed() {
  const { p, symbol } = useWords();
  const [, , radius, cord, start] = useParts();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}u}{\mathrm{d}t} = s \\ s = \omega_0\,\lambda\,\sqrt{\frac{1 + 2k/\ell^2}{\lambda^2 - a^2 \sin^2 u}} \\ \omega = \frac{\lambda^2\,\omega_0 - (\ell^2 + k)\,s}{\lambda^2 + \ell^2 + 2k} \\ k = a\,\ell\,\sin u \end{gathered}`}
        reads={p("computed.swing")}
        symbols={[
          symbol("u", "u", "rad"),
          symbol("t", "t", "s"),
          symbol("s", "s", "rad/s"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          start,
          symbol(String.raw`\lambda`, "lambda", "m"),
          cord,
          radius,
          symbol("k", "k", "m²"),
        ]}
      />
      <p>{p("computed.sources")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DespinTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.same")}</p>
      <p>{p("sweet.film")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <CordChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("chart.cords_caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.miss")}</p>
    </>
  );
}
