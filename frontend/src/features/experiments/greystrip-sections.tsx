/**
 * The text below the play of "One colour, two colours": `GreystripModel`, `GreystripComputed`, `GreystripTrick`.
 *
 * Apart from `greystrip-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `greystrip-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { PlaneView, SwatchView } from "./greystrip-views";
import type { Setup } from "./simulate/greystrip";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.greystrip.${part}.${key}`);
}

/** The exhibits this one stands beside, each with its sentence `model.to_<exhibit>`. */
const NEIGHBOURS: readonly Exhibit[] = ["samegrey", "afterimage", "thedress", "colourblind"];

export function GreystripModel() {
  const { t } = useTranslation();
  const m = useWords("model");
  const s = useWords("symbols");
  const share = { tex: "k", meaning: s("k") };
  const tints = { tex: String.raw`t_L,\ t_R`, meaning: s("t") };
  const grounds = { tex: "G_L,\\ G_R", meaning: s("G") };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`s = c - k\,G`}
        reads={m("taken")}
        symbols={[
          { tex: "s", meaning: s("s") },
          { tex: "c", meaning: s("c") },
          share,
          { tex: "G", meaning: s("ground") },
        ]}
      />
      <Equation
        tex={String.raw`c = t\,(G_R - G_L)`}
        reads={m("tint")}
        symbols={[{ tex: "c", meaning: s("c") }, { tex: "t", meaning: s("tint") }, grounds]}
      />
      <Equation tex={String.raw`t_R - t_L = k`} reads={m("match")} symbols={[tints, share]} />
      <Equation
        tex={String.raw`\bar k \pm \frac{\sigma}{\sqrt{n}}`}
        reads={m("mean")}
        symbols={[
          { tex: String.raw`\bar k`, meaning: s("mean") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("measured")}</p>
      <p>{m("limits")}</p>
      <p>{m("history")}</p>
      <ul className="list-disc space-y-1 pl-5">
        {NEIGHBOURS.map((exhibit) => (
          <li key={exhibit}>
            {m(`to_${exhibit}`)}{" "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </li>
        ))}
      </ul>
    </>
  );
}

export function GreystripComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} X &= X_n \left(f + \tfrac{a}{500}\right)^3 \\ Y &= f^3, \quad f = \tfrac{L + 16}{116} \\ Z &= Z_n \left(f - \tfrac{b}{200}\right)^3 \end{aligned}`}
        reads={c("lab")}
        symbols={[
          { tex: "X, Y, Z", meaning: s("XYZ") },
          { tex: "X_n, Z_n", meaning: s("white") },
          { tex: "L", meaning: s("L") },
          { tex: "a, b", meaning: s("ab") },
          { tex: "f", meaning: s("f") },
        ]}
      />
      <Equation
        tex={String.raw`S = 1 - \frac{\min(r, g, b)}{\max(r, g, b)}`}
        reads={c("saturation")}
        symbols={[
          { tex: "S", meaning: s("S") },
          { tex: "r, g, b", meaning: s("rgb") },
        ]}
      />
      <p>{c("fullest")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function GreystripTrick({ setup }: { setup: Setup | null }) {
  const { t } = useTranslation();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PlaneView setup={setup} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.greystrip.plane_caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("faint")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SwatchView setup={setup} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.greystrip.swatch.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("answer")}</p>
    </>
  );
}
