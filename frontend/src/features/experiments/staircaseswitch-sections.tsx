/**
 * The text below the play of two switches and one lamp: `StaircaseswitchModel` (the pair of wires,
 * even and odd, why the order does not matter, and that only two rules work), `StaircaseswitchComputed`
 * (the contacts, and how often plain switches do nothing) and `StaircaseswitchTrick`.
 *
 * Apart from `staircaseswitch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11).
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./staircaseswitch-views";

const OTHERS: readonly Exhibit[] = ["adder", "lights", "hamming"];

export function StaircaseswitchModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.staircaseswitch.model.${key}`);
  const s = (key: string) => t(`experiments.staircaseswitch.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("between")}</p>
      <Equation
        tex={String.raw`L = 1 \oplus s_1 \oplus s_2 \oplus \cdots \oplus s_n`}
        reads={m("rule")}
        symbols={[
          { tex: "L", meaning: s("L") },
          { tex: String.raw`s_1, \ldots, s_n`, meaning: s("s") },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <Equation
        tex={String.raw`L' = L \oplus 1`}
        reads={m("flip")}
        symbols={[
          { tex: "L", meaning: s("L") },
          { tex: "L'", meaning: s("after") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <Equation
        tex={String.raw`L_m = L_0 \oplus (m \bmod 2)`}
        reads={m("many")}
        symbols={[
          { tex: "L_m", meaning: s("Lm") },
          { tex: "L_0", meaning: s("L0") },
          { tex: "m", meaning: s("m") },
          { tex: String.raw`\bmod`, meaning: s("mod") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <p>{m("alone")}</p>
      <p>{m("rules")}</p>
      <p>{m("history")}</p>
      <p>
        {m("others")}{" "}
        {OTHERS.map((exhibit, k) => (
          <span key={exhibit}>
            {k > 0 && " · "}
            <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
          </span>
        ))}
      </p>
    </>
  );
}

export function StaircaseswitchComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.staircaseswitch.computed.${key}`);
  const s = (key: string) => t(`experiments.staircaseswitch.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} K &= 2 + 4\,(n - 2) + 2 \\ &= 4\,(n - 1) \end{aligned}`}
        reads={c("contacts")}
        symbols={[
          { tex: "K", meaning: s("K") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`w = \frac{1}{2^{n-1}}`}
        reads={c("share")}
        symbols={[
          { tex: "w", meaning: s("w") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("map")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StaircaseswitchTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.staircaseswitch.sweet.trick")}</p>
      <div className="mx-auto w-full max-w-2xl">
        <TrickView />
      </div>
      <p>{t("experiments.staircaseswitch.sweet.map")}</p>
      <p>{t("experiments.staircaseswitch.sweet.answer")}</p>
    </>
  );
}
