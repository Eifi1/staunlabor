/**
 * The text below the voice in helium's play: `HeliumvoiceModel`,
 * `HeliumvoiceComputed`, `HeliumvoiceTrick`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { HeliumvoiceRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GasView } from "./heliumvoice-views";

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

function GasEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.heliumvoice.model.${key}`);
  const s = (key: string) => t(`experiments.heliumvoice.symbols.${key}`);
  return (
    <>
      <p>{m("gas_intro")}</p>
      <Equation
        tex={String.raw`c = \sqrt{\frac{\gamma R T}{M}}`}
        reads={m("speed")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "R", meaning: s("R"), unit: "J/(mol·K)" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: "M", meaning: s("M"), unit: "kg/mol" },
        ]}
      />
      <p>{m("speeds")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M &= (1 - x)\,M_L + x\,M_G \\ C &= (1 - x)\,C_L + x\,C_G \\ \gamma &= \frac{C}{C - R} \end{aligned}`}
        reads={m("mixture")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: String.raw`M_L,\ M_G`, meaning: s("masses"), unit: "kg/mol" },
          { tex: "C", meaning: s("C"), unit: "J/(mol·K)" },
          { tex: String.raw`C_L,\ C_G`, meaning: s("heats"), unit: "J/(mol·K)" },
        ]}
      />
    </>
  );
}

function RoomEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.heliumvoice.model.${key}`);
  const s = (key: string) => t(`experiments.heliumvoice.symbols.${key}`);
  return (
    <>
      <p>{m("room_intro")}</p>
      <Equation
        tex={String.raw`F_n = \frac{c}{c_L}\,F_{n,L}, \qquad L' = \frac{c_L}{c}\,L`}
        reads={m("shift")}
        symbols={[
          { tex: "F_n", meaning: s("Fn"), unit: "Hz" },
          { tex: "F_{n,L}", meaning: s("FnL"), unit: "Hz" },
          { tex: "c_L", meaning: s("cL"), unit: "m/s" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "L'", meaning: s("Lp"), unit: "m" },
        ]}
      />
      <p>{m("walls_intro")}</p>
      <Equation
        tex={String.raw`F_1^{\,w} = \sqrt{F_1^2 + \frac{\gamma}{\gamma_L}\,F_w^2}, \qquad F_w = 180\ \text{Hz}`}
        reads={m("walls")}
        symbols={[
          { tex: String.raw`F_1^{\,w}`, meaning: s("F1w"), unit: "Hz" },
          { tex: "F_1", meaning: s("F1"), unit: "Hz" },
          { tex: "F_w", meaning: s("Fw"), unit: "Hz" },
          { tex: String.raw`\gamma_L`, meaning: s("gammaL") },
        ]}
      />
      <p>{m("measured")}</p>
    </>
  );
}

export function HeliumvoiceModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.heliumvoice.model.intro")}</p>
      <GasEquations />
      <RoomEquations />
    </>
  );
}

export function HeliumvoiceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.heliumvoice.computed.${key}`);
  const s = (key: string) => t(`experiments.heliumvoice.symbols.${key}`);
  return (
    <>
      <p>{c("search")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a_h = S(h f_0)\;T(h f_0)\;R(h f_0) \\ h = 1, 2, 3, \dots \end{gathered}`}
        reads={c("sound")}
        symbols={[
          { tex: "a_h", meaning: s("ah") },
          { tex: "h", meaning: s("h") },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "S", meaning: s("S") },
          { tex: "T", meaning: s("Tract") },
          { tex: "R", meaning: s("Rad") },
        ]}
      />
      <p>{c("private")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function HeliumvoiceTrick({ start }: { start: HeliumvoiceRequest | undefined }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.heliumvoice.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("child")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <GasView gas={start.gas} sharePct={start.share_pct} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.heliumvoice.trick.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("share")}</p>
      <Linked text={w("vowels")} exhibit="vowels" />
      <Linked text={w("bottles")} exhibit="bottles" />
    </>
  );
}
