/**
 * The text below the curls' play: `HaircurlModel`, `HaircurlComputed`, `HaircurlTrick`.
 *
 * Apart from `haircurl-page.tsx` from the first line (the size limits); the drawings are in `haircurl-views.tsx`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.haircurl.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.haircurl.${key}`), symbol };
}

export function HaircurlModel() {
  const { t } = useTranslation();
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`S = \frac{k + P}{k + 1}`}
        reads={p("model.balance")}
        symbols={[symbol("S", "S"), symbol("k", "k"), symbol("P", "P")]}
      />
      <p>{p("model.water")}</p>
      <Equation
        tex={String.raw`k = K\,\exp\left[-\left(\frac{\ln(1 + t/t_A)}{\tau_r}\right)^{0.28}\right]`}
        reads={p("model.creep")}
        symbols={[
          symbol("k", "k"),
          symbol("K", "K"),
          symbol("t", "t", "s"),
          symbol("t_A", "tA", "s"),
          symbol(String.raw`\tau_r`, "tau"),
        ]}
      />
      <p>{p("model.creep_numbers")}</p>
      <Equation
        tex={String.raw`\frac{1}{T_g} = \frac{w}{T_W} + \frac{1 - w}{T_H}`}
        reads={p("model.soft")}
        symbols={[symbol("T_g", "Tg", "K"), symbol("w", "w"), symbol("T_W", "TW", "K"), symbol("T_H", "TH", "K")]}
      />
      <p>{p("model.soft_numbers")}</p>
      <p>
        {p("model.to_vulcanise")}{" "}
        <TextLink href={exhibitEntry("vulcanise").path}>{t("experiments.exhibits.vulcanise.title")}</TextLink>
      </p>
    </>
  );
}

export function HaircurlComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.closed")}</p>
      <Equation
        tex={String.raw`t_{1/2} = t_A \left[\exp\left(\tau_r\,(\ln K)^{1/0.28}\right) - 1\right]`}
        reads={p("computed.half")}
        symbols={[
          symbol("t_{1/2}", "half", "s"),
          symbol("t_A", "tA", "s"),
          symbol(String.raw`\tau_r`, "tau"),
          symbol("K", "K"),
        ]}
      />
      <p>{p("computed.numbers")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HaircurlTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.perm")}</p>
      <p>{p("sweet.natural")}</p>
      <p>{p("sweet.hygrometer")}</p>
    </>
  );
}
