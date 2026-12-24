/**
 * The text below the play of the snowflake: `SnowflakeModel` (why six, the rule, why alike, real
 * snow), `SnowflakeComputed` (the spreading as diffusion, the whole numbers, the sources) and
 * `SnowflakeTrick` (why a corner runs ahead).
 *
 * Apart from `snowflake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `snowflake-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { CornerView } from "./snowflake-views";

export function SnowflakeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.snowflake.model.${key}`);
  const s = (key: string) => t(`experiments.snowflake.symbols.${key}`);
  return (
    <>
      <p>{m("six")}</p>
      <p>{m("cells")}</p>
      <Equation
        tex={String.raw`u' = \tfrac{1}{2}\,u + \tfrac{1}{12}\,(u_1 + u_2 + \dots + u_6)`}
        reads={m("spread")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "u'", meaning: s("u_after") },
          { tex: String.raw`u_1 \dots u_6`, meaning: s("u_six") },
        ]}
      />
      <Equation
        tex={String.raw`w' = w + u' + \gamma`}
        reads={m("keep")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "w'", meaning: s("w_after") },
          { tex: "u'", meaning: s("u_rim") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
        ]}
      />
      <p>{m("forms")}</p>
      <p>{m("alike")}</p>
      <p>{m("uneven")}</p>
      <p>{m("real")}</p>
      <p>
        {m("others")}{" "}
        <TextLink href={exhibitEntry("honeycomb").path}>{t("experiments.exhibits.honeycomb.title")}</TextLink>
      </p>
    </>
  );
}

export function SnowflakeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.snowflake.computed.${key}`);
  const s = (key: string) => t(`experiments.snowflake.symbols.${key}`);
  return (
    <>
      <p>{c("grid")}</p>
      <Equation
        tex={String.raw`\frac{\partial u}{\partial t} = D\,\nabla^2 u, \qquad D = \tfrac{1}{8}`}
        reads={c("diffusion")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: "t", meaning: s("t") },
          { tex: "D", meaning: s("D") },
          { tex: String.raw`\nabla^2 u`, meaning: s("laplace") },
        ]}
      />
      <p>{c("whole")}</p>
      <Equation
        tex={String.raw`u = \tfrac{1}{6}\,(u_1 + u_2 + \dots + u_6)`}
        reads={c("rest")}
        symbols={[
          { tex: "u", meaning: s("u") },
          { tex: String.raw`u_1 \dots u_6`, meaning: s("u_six") },
        ]}
      />
      <p>{c("sources")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SnowflakeTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.snowflake.sweet.corner")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CornerView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.snowflake.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.snowflake.sweet.arms")}</p>
    </>
  );
}
