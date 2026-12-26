/**
 * The text below the play of the discus against the wind: `DiscusthrowModel`, `DiscusthrowComputed`, `DiscusthrowTrick`.
 *
 * Apart from `discusthrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `discusthrow-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./discusthrow-views";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.discusthrow.symbols.${key}`),
    unit,
  });
  return { t, p: (key: string) => t(`experiments.discusthrow.${key}`), symbol };
}

const CL = String.raw`C_\mathrm{L}`;
const CD = String.raw`C_\mathrm{D}`;

export function DiscusthrowModel() {
  const { t, p, symbol } = useWords();
  const links = [
    ["frisbee", "to_frisbee"],
    ["sail", "to_sail"],
  ] as const;
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`u = \sqrt{(v_x + w)^2 + v_y^2}`}
        reads={p("model.stream")}
        symbols={[
          symbol("u", "u", "m/s"),
          symbol("v_x", "vx", "m/s"),
          symbol("v_y", "vy", "m/s"),
          symbol("w", "w", "m/s"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} L = \tfrac12\,\rho\,u^2 A\;${CL}(\alpha) \\ D = \tfrac12\,\rho\,u^2 A\;${CD}(\alpha) \end{gathered}`}
        reads={p("model.forces")}
        symbols={[
          symbol("L", "L", "N"),
          symbol("D", "D", "N"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("u", "u", "m/s"),
          symbol("A", "A", "m²"),
          symbol(CL, "CL"),
          symbol(CD, "CD"),
          symbol(String.raw`\alpha`, "alpha", "°"),
        ]}
      />
      <Equation
        tex={String.raw`\alpha = \delta - \arctan\frac{v_y}{v_x + w}`}
        reads={p("model.angle")}
        symbols={[
          symbol(String.raw`\alpha`, "alpha", "°"),
          symbol(String.raw`\delta`, "delta", "°"),
          symbol("v_x", "vx", "m/s"),
          symbol("v_y", "vy", "m/s"),
          symbol("w", "w", "m/s"),
        ]}
      />
      <p>{p("model.spin")}</p>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {p(`model.${key}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function DiscusthrowComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.steps")}</p>
      <Equation
        tex={String.raw`\begin{aligned} m\,\dot v_x &= -\frac{D\,(v_x + w) + L\,v_y}{u} \\[6pt] m\,\dot v_y &= -m\,g - \frac{D\,v_y - L\,(v_x + w)}{u} \end{aligned}`}
        reads={p("computed.motion")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\dot v_x`, "vxdot", "m/s²"),
          symbol(String.raw`\dot v_y`, "vydot", "m/s²"),
          symbol("L", "L", "N"),
          symbol("D", "D", "N"),
          symbol("v_x", "vx", "m/s"),
          symbol("v_y", "vy", "m/s"),
          symbol("w", "w", "m/s"),
          symbol("u", "u", "m/s"),
        ]}
      />
      <p>{p("computed.best")}</p>
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.compared")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function DiscusthrowTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.stream")}</p>
      <p>{p("sweet.flat")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.steep")}</p>
      <p>{p("sweet.behind")}</p>
    </>
  );
}
