/**
 * The text below the play of the page `antenna`: `AntennaModel`, `AntennaComputed`, `AntennaTrick`. The page holds the state and
 * the play, `antenna-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { RodsView } from "./antenna-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.antenna.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["string", "to_string"],
    ["radio", "to_radio"],
    ["fmradio", "to_fmradio"],
    ["wifihole", "to_wifihole"],
  ];
  return (
    <>
      {links.map(([exhibit, key]) => (
        <p key={exhibit}>
          {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}

export function AntennaModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const length = { tex: String.raw`\ell`, meaning: s("l"), unit: "m" };
  const wave = { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" };
  const radiation = { tex: "R", meaning: s("R"), unit: "Ω" };
  const reactance = { tex: "X", meaning: s("X"), unit: "Ω" };
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`\ell \approx \frac{\lambda}{2} = \frac{c}{2f}`}
        reads={m("half")}
        symbols={[length, wave, { tex: "c", meaning: s("c"), unit: "m/s" }, { tex: "f", meaning: s("f"), unit: "Hz" }]}
      />
      <p>{m("half_numbers")}</p>
      <p>{m("against")}</p>
      <Equation
        tex={String.raw`p = \frac{4\,R_0^2\,\tan^2\!\left(\tfrac{\pi\ell}{2\lambda}\right)}{(R + R_0)^2 + X^2}`}
        reads={m("share")}
        symbols={[
          { tex: "p", meaning: s("p") },
          radiation,
          reactance,
          { tex: "R_0", meaning: s("R0"), unit: "Ω" },
          length,
          wave,
        ]}
      />
      <p>{m("share_numbers")}</p>
      <Equation
        tex={String.raw`R \approx 20\,\pi^2\left(\frac{\ell}{\lambda}\right)^{\!2}`}
        reads={m("short")}
        symbols={[radiation, length, wave]}
      />
      <Equation
        tex={String.raw`h = \frac{R_c}{R + R_c}, \quad R_c = \frac{|X|}{Q}`}
        reads={m("coil")}
        symbols={[
          { tex: "h", meaning: s("h") },
          { tex: "R_c", meaning: s("Rc"), unit: "Ω" },
          radiation,
          reactance,
          { tex: "Q", meaning: s("Q") },
        ]}
      />
      <p>{m("coil_numbers")}</p>
      <Neighbours />
    </>
  );
}

export function AntennaComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`I(z) = I_0 \sin\!\left(\tfrac{2\pi}{\lambda}\left(\tfrac{\ell}{2} - |z|\right)\right)`}
        reads={c("current")}
        symbols={[
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "I_0", meaning: s("I0"), unit: "A" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function AntennaTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RodsView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <p>{w("why")}</p>
      <p>{w("phone")}</p>
      <p>{w("short")}</p>
    </>
  );
}
