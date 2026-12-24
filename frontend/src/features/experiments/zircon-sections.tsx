/**
 * The text below the play of the crystal with two clocks: `ZirconModel`, `ZirconComputed`,
 * `ZirconTrick`.
 *
 * Apart from `zircon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `zircon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { meteoriteAgeMyr } from "./simulate/zircon";
import { MeteoritesView } from "./zircon-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string, o?: Record<string, string>) => t(`experiments.zircon.${part}.${key}`, o);
}

/** A sentence that ends in a link to the exhibit beside this one. */
function LinkLine({ text, to }: { text: string; to: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>
    </p>
  );
}

const LEAD_206 = String.raw`{}^{206}\mathrm{Pb}`;
const LEAD_207 = String.raw`{}^{207}\mathrm{Pb}`;
const URANIUM_238 = String.raw`{}^{238}\mathrm{U}`;
const URANIUM_235 = String.raw`{}^{235}\mathrm{U}`;

/** The legend's entries that more than one formula needs. */
function useLegend() {
  const s = useWords("symbols");
  return {
    leads: [
      { tex: `${LEAD_206},\\ ${LEAD_207}`, meaning: s("Pb") },
      { tex: `${URANIUM_238},\\ ${URANIUM_235}`, meaning: s("U") },
    ],
    rates: { tex: String.raw`\lambda_8,\ \lambda_5`, meaning: s("lambda"), unit: "1/a" },
    age: { tex: "t", meaning: s("t"), unit: "a" },
  };
}

export function ZirconModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const { leads, rates, age } = useLegend();
  return (
    <>
      <p>{m("intro")}</p>
      <LinkLine text={m("decay")} to="decay" />
      <Equation
        tex={String.raw`\begin{aligned} \frac{${LEAD_206}}{${URANIUM_238}} &= e^{\lambda_8 t} - 1 \\[1ex] \frac{${LEAD_207}}{${URANIUM_235}} &= e^{\lambda_5 t} - 1 \end{aligned}`}
        reads={m("grown")}
        symbols={[...leads, rates, age]}
      />
      <Equation
        tex={String.raw`\begin{aligned} t_8 &= \frac{1}{\lambda_8}\,\ln\!\left(1 + \frac{${LEAD_206}}{${URANIUM_238}}\right) \\[1ex] t_5 &= \frac{1}{\lambda_5}\,\ln\!\left(1 + \frac{${LEAD_207}}{${URANIUM_235}}\right) \end{aligned}`}
        reads={m("clocks")}
        symbols={[{ tex: String.raw`t_8,\ t_5`, meaning: s("t85"), unit: "a" }, rates, ...leads]}
      />
      <p>{m("curve")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \frac{\mathrm{Pb}}{\mathrm{U}} = {}& (1 - v)\left(e^{\lambda T} - e^{\lambda E}\right) \\ & + e^{\lambda E} - 1 \end{aligned}`}
        reads={m("lost")}
        symbols={[
          { tex: String.raw`\mathrm{Pb}/\mathrm{U}`, meaning: s("ratio") },
          { tex: "v", meaning: s("v") },
          { tex: String.raw`\lambda`, meaning: s("lambda1"), unit: "1/a" },
          { tex: "T", meaning: s("T"), unit: "a" },
          { tex: "E", meaning: s("E"), unit: "a" },
        ]}
      />
      <p>{m("leaks")}</p>
      <p>{m("doubt")}</p>
      <LinkLine text={m("carbon")} to="carbon" />
    </>
  );
}

export function ZirconComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  const { rates, age } = useLegend();
  const k = { tex: "k", meaning: s("k") };
  return (
    <>
      <p>{c("intro")}</p>
      <Equation
        tex={String.raw`\frac{${LEAD_207}}{${LEAD_206}} = \frac{1}{k}\cdot\frac{e^{\lambda_5 t} - 1}{e^{\lambda_8 t} - 1}`}
        reads={c("leads")}
        symbols={[{ tex: `${LEAD_206},\\ ${LEAD_207}`, meaning: s("Pb") }, k, rates, age]}
      />
      <Equation
        tex={String.raw`e^{\lambda_8 t} - 1 = a + b\left(e^{\lambda_5 t} - 1\right)`}
        reads={c("line")}
        symbols={[{ tex: String.raw`a,\ b`, meaning: s("ab") }, rates, age]}
      />
      <p>{c("jackhills")}</p>
      <p>{c("vermont")}</p>
      <Equation
        tex={String.raw`\frac{\Delta({${LEAD_207}}/{}^{204}\mathrm{Pb})}{\Delta({${LEAD_206}}/{}^{204}\mathrm{Pb})} = \frac{1}{k}\cdot\frac{e^{\lambda_5 t} - 1}{e^{\lambda_8 t} - 1}`}
        reads={c("meteorites")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta") },
          { tex: String.raw`{}^{204}\mathrm{Pb}`, meaning: s("Pb204") },
          k,
          rates,
          age,
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function ZirconTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("leads")}</p>
      <p>{w("earth")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <MeteoritesView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.zircon.meteorites.caption", { gyr: formatNumber(meteoriteAgeMyr() / 1000, 2, locale) })}
        </figcaption>
      </figure>
      <p>{w("today")}</p>
    </>
  );
}
