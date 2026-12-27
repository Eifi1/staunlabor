/**
 * The text below the play of the voice played faster: `SpeedyvoiceModel`, `SpeedyvoiceComputed`, `SpeedyvoiceTrick`.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import type { SpeedyvoiceRequest } from "@/shared/types/experiments";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { LuckView } from "./speedyvoice-views";

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The recording run faster, and cut into pieces. */
function PieceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.speedyvoice.model.${key}`);
  const s = (key: string) => t(`experiments.speedyvoice.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} y(t) &= x(r\,t) \\ f' &= r\,f \end{aligned}`}
        reads={m("tape")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "y", meaning: s("y") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "r", meaning: s("r") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "f'", meaning: s("fp"), unit: "Hz" },
        ]}
      />
      <p>{m("pieces_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} y(t) &= \sum_k w(t - kH) \\ &\qquad {} \cdot x(t - kH + m_k) \\ m_k &= r\,k\,H + \delta_k \\ w(s) &= \cos^2\frac{\pi s}{2H}, \quad |s| \le H \end{aligned}`}
        reads={m("pieces")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "H", meaning: s("H"), unit: "s" },
          { tex: "m_k", meaning: s("m"), unit: "s" },
          { tex: String.raw`\delta_k`, meaning: s("delta"), unit: "s" },
          { tex: "w", meaning: s("w") },
          { tex: "s", meaning: s("s"), unit: "s" },
        ]}
      />
    </>
  );
}

/** What a seam does to a tone, what blind seams make of the voice, and how far a piece must move. */
function SeamEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.speedyvoice.model.${key}`);
  const s = (key: string) => t(`experiments.speedyvoice.symbols.${key}`);
  return (
    <>
      <p>{m("seam_intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} n &= (r - 1)\,H\,f_0 \\ A &= |\cos \pi n| \end{aligned}`}
        reads={m("seam")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <Equation
        tex={String.raw`f = r\,h\,f_0 - \frac{j}{H}`}
        reads={m("hum")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("hum_numbers")}</p>
      <Equation
        tex={String.raw`|\delta_k| \le \Delta, \qquad \Delta \ge \frac{1}{2 f_0}`}
        reads={m("enough")}
        symbols={[{ tex: String.raw`\Delta`, meaning: s("Delta"), unit: "s" }]}
      />
      <p>{m("enough_numbers")}</p>
    </>
  );
}

export function SpeedyvoiceModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.speedyvoice.model.intro")}</p>
      <PieceEquations />
      <SeamEquations />
    </>
  );
}

export function SpeedyvoiceComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.speedyvoice.computed.${key}`);
  const s = (key: string) => t(`experiments.speedyvoice.symbols.${key}`);
  return (
    <>
      <p>{c("voice")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \min_{\delta_k} \sum_{0 \le s < H} \big(x(m_{k-1} + s) \\ {} - x(m_k - H + s)\big)^2 \end{gathered}`}
        reads={c("search")}
        symbols={[
          { tex: "m_{k-1}", meaning: s("before"), unit: "s" },
          { tex: "m_k", meaning: s("m"), unit: "s" },
          { tex: "s", meaning: s("sample"), unit: "s" },
        ]}
      />
      <p>{c("pitch")}</p>
      <p>{c("private")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SpeedyvoiceTrick({ start }: { start: SpeedyvoiceRequest | undefined }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.speedyvoice.sweet.${key}`);
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("luck")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <LuckView start={start} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.speedyvoice.luck.caption")}
          </figcaption>
        </figure>
      )}
      <p>{w("heard")}</p>
      <Linked text={w("helium")} exhibit="heliumvoice" />
      <Linked text={w("pitchfinder")} exhibit="pitchfinder" />
    </>
  );
}
