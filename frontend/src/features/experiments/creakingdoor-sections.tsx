/**
 * The text below the play of the creaking door: `CreakingdoorModel`, `CreakingdoorComputed`, `CreakingdoorTrick`.
 *
 * Apart from `creakingdoor-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `creakingdoor-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { FaultView } from "./creakingdoor-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.creakingdoor.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.creakingdoor.${key}`), symbol };
}

/** A paragraph that ends in links to other exhibits. */
function Linked({ text, exhibits }: { text: string; exhibits: Exhibit[] }) {
  const { t } = useTranslation();
  return (
    <p>
      {text}{" "}
      {exhibits.map((exhibit, i) => (
        <span key={exhibit}>
          {i > 0 && " · "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </span>
      ))}
    </p>
  );
}

export function CreakingdoorModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m\,\ddot{x} = R - k\,x`}
        reads={p("model.motion")}
        symbols={[
          symbol("m", "m", "kg"),
          symbol(String.raw`\ddot{x}`, "a", "m/s²"),
          symbol("R", "R", "N"),
          symbol("k", "k", "N/m"),
          symbol("x", "x", "m"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} R(w) = {} & N\Big(\mu_k + s\,\frac{\mu_s - \mu_k}{1 + w/w_0}\Big) \\ & {} + c\,w \end{aligned}`}
        reads={p("model.friction")}
        symbols={[
          symbol("w", "w", "m/s"),
          symbol("N", "N", "N"),
          symbol(String.raw`\mu_s`, "mus"),
          symbol(String.raw`\mu_k`, "muk"),
          symbol("s", "s"),
          symbol("w_0", "w0", "m/s"),
          symbol("c", "c", "kg/s"),
        ]}
      />
      <Equation
        tex={String.raw`w^* = w_0\left(\sqrt{\frac{s\,N\,(\mu_s - \mu_k)}{c\,w_0}} - 1\right)`}
        reads={p("model.from")}
        symbols={[
          symbol("w^*", "wstar", "m/s"),
          symbol("w_0", "w0", "m/s"),
          symbol("s", "s"),
          symbol("N", "N", "N"),
          symbol(String.raw`\mu_s`, "mus"),
          symbol(String.raw`\mu_k`, "muk"),
          symbol("c", "c", "kg/s"),
        ]}
      />
      <p>{p("model.until")}</p>
      <Linked text={p("model.links")} exhibits={["chalksqueak", "bowedstring"]} />
    </>
  );
}

export function CreakingdoorComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.box")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \ddot{u}_i = {} & D - u_i - \varphi(\dot{u}_i) \\ & {} + l^2\,(u_{i+1} - 2u_i + u_{i-1}) \end{aligned}`}
        reads={p("computed.fault")}
        symbols={[
          symbol("u_i", "u"),
          symbol(String.raw`\ddot{u}_i`, "udd"),
          symbol("D", "D"),
          symbol(String.raw`\varphi`, "phi"),
          symbol("l^2", "l2"),
        ]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CreakingdoorTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.why")}</p>
      <p>{p("sweet.past")}</p>
      <p>{p("sweet.fault")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <FaultView />
        <figcaption className="text-center text-caption text-muted">{p("fault.caption")}</figcaption>
      </figure>
      <Linked text={p("sweet.quakes")} exhibits={["quake"]} />
    </>
  );
}
