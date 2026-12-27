/**
 * The text below the painted hole's play: `StreetpaintingModel`, `StreetpaintingComputed`, `StreetpaintingTrick`.
 *
 * The page holds the state and the play, `streetpainting-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** A sentence that ends in another exhibit's name. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function StreetpaintingModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.streetpainting.model.${key}`);
  const s = (key: string) => t(`experiments.streetpainting.symbols.${key}`);
  const point = [
    { tex: "P'", meaning: s("Pp") },
    { tex: "P", meaning: s("P") },
    { tex: "S", meaning: s("S") },
    { tex: "h", meaning: s("h"), unit: "m" },
  ];
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`P' = S + \frac{h}{h + T}\,(P - S)`}
        reads={m("pit")}
        symbols={[...point, { tex: "T", meaning: s("T"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`P' = S + \frac{h}{h - H}\,(P - S)`}
        reads={m("block")}
        symbols={[...point, { tex: "H", meaning: s("H"), unit: "m" }]}
      />
      <p>{m("numbers")}</p>
      <p>{m("elsewhere")}</p>
      <Equation
        tex={String.raw`\tan\beta = \frac{\Delta}{h^*}`}
        reads={m("lean")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "m" },
          { tex: "h^*", meaning: s("hs"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T^* = T\,\frac{h^*}{h}`}
        reads={m("depth")}
        symbols={[
          { tex: "T^*", meaning: s("Ts"), unit: "m" },
          { tex: "T", meaning: s("T"), unit: "m" },
          { tex: "h^*", meaning: s("hs"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("people")}</p>
      <p>{m("street")}</p>
      <Linked text={m("chair")} exhibit="chair" />
      <Linked text={m("room")} exhibit="room" />
      <Linked text={m("cylinder")} exhibit="cylinder" />
    </>
  );
}

export function StreetpaintingComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.streetpainting.computed.${key}`);
  const s = (key: string) => t(`experiments.streetpainting.symbols.${key}`);
  return (
    <>
      <p>{c("faces")}</p>
      <Equation
        tex={String.raw`T_0 = \frac{h\,L}{D}`}
        reads={c("floor")}
        symbols={[
          { tex: "T_0", meaning: s("T0"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{c("read")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function StreetpaintingTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.streetpainting.sweet.answer")}</p>
      <p>{t("experiments.streetpainting.sweet.inside")}</p>
      <p>{t("experiments.streetpainting.sweet.eye")}</p>
    </>
  );
}
