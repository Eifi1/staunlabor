/**
 * The text below the play of the high throw into the basket: `FreethrowModel`, `FreethrowComputed`, `FreethrowTrick`.
 *
 * Apart from `freethrow-page.tsx` (the size limits): the page holds the state and the play, `freethrow-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { FreethrowRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ChanceChart } from "./freethrow-views";
import { figures } from "./simulate/freethrow";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.freethrow.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.freethrow.${key}`), symbol };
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

export function FreethrowModel() {
  const { p, symbol } = useWords();
  const angle = symbol(String.raw`\theta`, "theta", "°");
  const speed = symbol("v", "v", "m/s");
  const [x, y] = [symbol("x", "x", "m"), symbol("y", "y", "m")];
  const [height, rim] = [symbol("h", "h", "m"), symbol("H", "H", "m")];
  const [distance, ring, ball] = [symbol("d", "d", "m"), symbol("R", "R", "m"), symbol("r", "r", "m")];
  const descent = symbol(String.raw`\alpha`, "alpha", "°");
  return (
    <>
      <p>{p("model.flight_intro")}</p>
      <Equation
        tex={String.raw`y = h + x\tan\theta - \frac{g\,x^2}{2v^2\cos^2\theta}`}
        reads={p("model.flight")}
        symbols={[y, height, x, angle, symbol("g", "g", "m/s²"), speed]}
      />
      <p>{p("model.slit_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}s = 2R\sin\alpha \\ \tan\alpha = \tan\theta - \frac{2(H - h)}{d}\end{gathered}`}
        reads={p("model.slit")}
        symbols={[symbol("s", "s", "m"), ring, descent, angle, rim, height, distance]}
      />
      <p>{p("model.slit_numbers")}</p>
      <p>{p("model.counts_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered}(x - d + R)^2 + (y - H)^2 > r^2 \\ y = H:\quad x \le d + R - r\end{gathered}`}
        reads={p("model.counts")}
        symbols={[x, y, distance, ring, rim, ball]}
      />
      <p>{p("model.sizes")}</p>
      <p>{p("model.window_numbers")}</p>
      <p>{p("model.slowest_intro")}</p>
      <Equation
        tex={String.raw`\theta^* = \frac{1}{2}\left(90° + \arctan\frac{H - h}{d}\right)`}
        reads={p("model.slowest")}
        symbols={[symbol(String.raw`\theta^*`, "theta_star", "°"), rim, height, distance]}
      />
      <p>{p("model.left_out")}</p>
      <p>{p("model.players")}</p>
      <Linked text={p("model.to_fallingapple")} exhibit="fallingapple" />
      <Linked text={p("model.to_outfielder")} exhibit="outfielder" />
      <Linked text={p("model.to_galton")} exhibit="galton" />
    </>
  );
}

export function FreethrowComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.bounds")}</p>
      <p>{p("computed.chance_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned}P &= \sum_i w_i\,\bigl(\Phi(b_i) - \Phi(a_i)\bigr) \\ a_i &= \frac{v_i^{-} - v}{\sigma_v}, \quad b_i = \frac{v_i^{+} - v}{\sigma_v}\end{aligned}`}
        reads={p("computed.chance")}
        symbols={[
          symbol("P", "P"),
          symbol("w_i", "wi"),
          symbol(String.raw`\Phi`, "Phi"),
          symbol("a_i,\\ b_i", "ab"),
          symbol("v_i^{-},\\ v_i^{+}", "vi", "m/s"),
          symbol("v", "v", "m/s"),
          symbol(String.raw`\sigma_v`, "sigma_v", "m/s"),
        ]}
      />
      <p>{p("computed.best")}</p>
      <p>{p("computed.series")}</p>
    </>
  );
}

export function FreethrowTrick({ start }: { start: FreethrowRequest | null }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.basket")}</p>
      <p>{p("sweet.pace")}</p>
      <p>{p("sweet.answer")}</p>
      {start && <TrickChart start={start} />}
      <p>{p("sweet.others")}</p>
    </>
  );
}

/** The chart of the chances from the page's own place and with its hand. */
function TrickChart({ start }: { start: FreethrowRequest }) {
  const { p } = useWords();
  const { place, hand, slowest } = useMemo(() => {
    const { height_m, distance_m, angle_deg, speed_m_s, angle_error_deg, speed_error_pct } = start;
    const at = { height_m, distance_m };
    return {
      place: at,
      hand: { angle_error_deg, speed_error_pct },
      slowest: figures(at, { angle_deg, speed_m_s }).slowest_deg,
    };
  }, [start]);
  return (
    <figure className="mx-auto w-full max-w-xl space-y-1">
      <ChanceChart place={place} hand={hand} slowest={slowest} />
      <figcaption className="text-center text-caption text-muted">{p("chart.chance_caption")}</figcaption>
    </figure>
  );
}
