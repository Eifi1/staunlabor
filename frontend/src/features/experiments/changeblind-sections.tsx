/**
 * The text below the missing window's play: `ChangeblindModel`, `ChangeblindComputed`,
 * `ChangeblindTrick`.
 *
 * Apart from `changeblind-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `changeblind-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { MeasuredView } from "./changeblind-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** Every symbol of the page's formulas and its unit; its meaning is `experiments.changeblind.symbols.<key>`. */
const SYMBOLS = {
  T: { tex: "T", unit: "ms" },
  ts: { tex: String.raw`t_{\text{s}}`, unit: "ms" },
  tb: { tex: String.raw`t_{\text{b}}`, unit: "ms" },
  tau: { tex: String.raw`\tau`, unit: "ms" },
  h: { tex: "h" },
  N: { tex: "N" },
  k: { tex: "k" },
  P: { tex: "P(k)" },
  Pz: { tex: "P_z(k)" },
  kbar: { tex: String.raw`\bar k` },
  kz: { tex: String.raw`\bar k_z` },
  r: { tex: "r" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.changeblind.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.changeblind.symbols.${key}`) }))}
    />
  );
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

export function ChangeblindModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.changeblind.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula
        tex={String.raw`T = t_{\text{s}} + t_{\text{b}}, \qquad \tau = \frac{T}{h}`}
        reads="model.pace"
        symbols={["T", "ts", "tb", "tau", "h"]}
      />
      <Formula
        tex={String.raw`P(k) = \min\left(1,\ \frac{k\,h}{N}\right)`}
        reads="model.chance"
        symbols={["P", "k", "h", "N"]}
      />
      <p>{m("numbers")}</p>
      <Formula
        tex={String.raw`P_z(k) = 1 - \left(1 - \frac{h}{N}\right)^{k}, \qquad \bar k_z = \frac{N}{h}`}
        reads="model.forgets"
        symbols={["Pz", "kz", "k", "h", "N"]}
      />
      <p>{m("memory")}</p>
      <p>{m("scene")}</p>
      <p>{m("assumed")}</p>
    </>
  );
}

export function ChangeblindComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.changeblind.computed.${key}`);
  return (
    <>
      <Formula
        tex={String.raw`\bar k = \frac{1}{N} \sum_{r=1}^{N} \left\lceil \frac{r}{h} \right\rceil`}
        reads="computed.mean"
        symbols={["kbar", "r", "h", "N"]}
      />
      <p>{c("drawn")}</p>
      <p>{c("clock")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function ChangeblindTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.changeblind.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeasuredView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.changeblind.trick.caption")}
        </figcaption>
      </figure>
      <Linked text={s("phi")} exhibit="phi" />
      <Linked text={s("stroop")} exhibit="stroop" />
    </>
  );
}
