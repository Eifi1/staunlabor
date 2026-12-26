/**
 * The text below the cable-stayed bridge's play: `CablestayModel`, `CablestayComputed`, `CablestayTrick`.
 *
 * Apart from `cablestay-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `cablestay-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SteelChart } from "./cablestay-views";
import { exhibitEntry } from "./exhibits";
import type { Setup } from "./simulate/cablestay";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.cablestay.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.cablestay.${key}`), symbol };
}

const ALPHA = String.raw`\alpha`;

export function CablestayModel() {
  const { p, symbol } = useWords();
  const weight = symbol("P", "P", "N");
  const angle = symbol(ALPHA, "alpha");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T = \frac{P}{\sin\alpha}`}
        reads={p("model.pull")}
        symbols={[symbol("T", "T", "N"), weight, angle]}
      />
      <Equation
        tex={String.raw`N = \frac{P}{\tan\alpha}`}
        reads={p("model.push")}
        symbols={[symbol("N", "N", "N"), weight, angle]}
      />
      <Equation
        tex={String.raw`D = \sum_k N_k`}
        reads={p("model.sum")}
        symbols={[symbol("D", "D", "N"), symbol("N_k", "N", "N"), symbol("k", "k")]}
      />
      <p>{p("model.balance")}</p>
    </>
  );
}

export function CablestayComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`D = \frac{w\,a^2}{2\,H}`}
        reads={p("computed.fan")}
        symbols={[symbol("D", "D", "N"), symbol("w", "w", "N/m"), symbol("a", "a", "m"), symbol("H", "H", "m")]}
      />
      <Equation
        tex={String.raw`G = \frac{\gamma}{\sigma} \cdot 2 \sum_k T_k\,\ell_k`}
        reads={p("computed.steel")}
        symbols={[
          symbol("G", "G", "N"),
          symbol(String.raw`\gamma`, "gamma", "N/m³"),
          symbol(String.raw`\sigma`, "sigma", "N/m²"),
          symbol("T_k", "T", "N"),
          symbol(String.raw`\ell_k`, "l", "m"),
          symbol("k", "k"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** What holds the bridge, and how high its pylon should be. */
export function CablestayTrick({ setup }: { setup: Setup | null }) {
  const { p } = useWords();
  const { t } = useTranslation();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SteelChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.height")}</p>
      <p>{p("sweet.size")}</p>
      <p>
        {p("sweet.links")}{" "}
        <TextLink href={exhibitEntry("suspension").path}>{t("experiments.exhibits.suspension.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("clothesline").path}>{t("experiments.exhibits.clothesline.title")}</TextLink>,{" "}
        <TextLink href={exhibitEntry("truss").path}>{t("experiments.exhibits.truss.title")}</TextLink>
      </p>
    </>
  );
}
