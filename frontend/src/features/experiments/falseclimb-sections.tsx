/**
 * The text parts of the page on speeding up and climbing: `FalseclimbModel`, `FalseclimbComputed`, `FalseclimbTrick`.
 *
 * Apart from `falseclimb-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `falseclimb-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PushChart } from "./falseclimb-views";
import type { FalseclimbFigures } from "./simulate/falseclimb";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.falseclimb.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.falseclimb.${key}`), symbol };
}

export function FalseclimbModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\psi = \arctan\frac{a + g\sin\theta}{g\cos\theta}`}
        reads={p("model.pull")}
        symbols={[
          symbol(String.raw`\psi`, "psi", "°"),
          symbol("a", "a", "m/s²"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\theta`, "theta", "°"),
        ]}
      />
      <p>{p("model.pull_numbers")}</p>
      <Equation
        tex={String.raw`f = \sqrt{g^2 + a^2 + 2\,a\,g\sin\theta}`}
        reads={p("model.strength")}
        symbols={[symbol("f", "f", "m/s²")]}
      />
      <p>{p("model.strength_numbers")}</p>
      <p>{p("model.people")}</p>
      <p>{p("model.accident")}</p>
    </>
  );
}

export function FalseclimbComputed() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\frac{d\lambda}{dt} = \frac{\lambda_\infty - \lambda}{\tau}`}
        reads={p("computed.lag")}
        symbols={[
          symbol(String.raw`\lambda`, "lambda", "°"),
          symbol(String.raw`\lambda_\infty`, "whole", "°"),
          symbol(String.raw`\tau`, "tau", "s"),
          symbol("t", "t", "s"),
        ]}
      />
      <Equation
        tex={String.raw`\lambda(t) = \lambda_\infty\left(1 - e^{-t/\tau}\right)`}
        reads={p("computed.solved")}
        symbols={[symbol(String.raw`\lambda(t)`, "lambda", "°"), symbol(String.raw`\lambda_\infty`, "whole", "°")]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
      <p>
        {p("computed.sinking")}{" "}
        <TextLink href={exhibitEntry("sinking").path}>{t("experiments.exhibits.sinking.title")}</TextLink>
      </p>
    </>
  );
}

/** `shown`: the start's figures, once they are there. */
export function FalseclimbTrick({ shown }: { shown: FalseclimbFigures | null }) {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("sweet.ear")}</p>
      <Equation
        tex={String.raw`s = a + g\sin\theta`}
        reads={p("sweet.surplus")}
        symbols={[
          symbol("s", "s", "m/s²"),
          symbol("a", "a", "m/s²"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\theta`, "theta", "°"),
        ]}
      />
      <p>{p("sweet.same")}</p>
      {shown && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PushChart shown={shown} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.trap")}</p>
    </>
  );
}
