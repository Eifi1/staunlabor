/**
 * The text below the play on charging without a plug: `WirelesschargeModel`, `WirelesschargeComputed`, `WirelesschargeTrick`. The page
 * holds the state and the play, `wirelesscharge-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import type { Setup } from "./simulate/wirelesscharge";
import { CouplingChart } from "./wirelesscharge-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.wirelesscharge.${part}.${key}`);
}

/** What two turns share, and from it the coupling of the two coils. */
function CouplingEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`M_{12} = \frac{\mu_0}{4\pi} \oint\!\!\oint \frac{\mathrm{d}\boldsymbol{l}_1 \cdot \mathrm{d}\boldsymbol{l}_2}{s}`}
        reads={m("turns")}
        symbols={[
          { tex: "M_{12}", meaning: s("M12"), unit: "H" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
          { tex: String.raw`\boldsymbol{l}_1, \boldsymbol{l}_2`, meaning: s("l"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`k = \frac{M}{L}`}
        reads={m("coupling")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "M", meaning: s("M"), unit: "H" },
          { tex: "L", meaning: s("L"), unit: "H" },
        ]}
      />
    </>
  );
}

/** From the coupling and the coils' quality to the share that arrives. */
function ShareEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} U = |k|\,Q \\[4pt] Q = \frac{\omega L}{R} \end{gathered}`}
        reads={m("merit")}
        symbols={[
          { tex: "U", meaning: s("U") },
          { tex: "k", meaning: s("k") },
          { tex: "Q", meaning: s("Q") },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "L", meaning: s("L"), unit: "H" },
          { tex: "R", meaning: s("R"), unit: "Ω" },
        ]}
      />
      <Equation
        tex={String.raw`\eta = \frac{U^2}{\left(1 + \sqrt{1 + U^2}\right)^2}`}
        reads={m("share")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "U", meaning: s("U") },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("capacitor")}</p>
      <Equation
        tex={String.raw`\frac{P}{P_0} = \left(\frac{k}{k_0}\right)^2`}
        reads={m("held")}
        symbols={[
          { tex: "P, P_0", meaning: s("P"), unit: "W" },
          { tex: "k, k_0", meaning: s("k0") },
        ]}
      />
    </>
  );
}

/** The neighbours: iron between two coils, and a card that lives on a reader's field. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["transformer", "to_transformer"],
    ["rfid", "to_rfid"],
  ];
  return links.map(([exhibit, key]) => (
    <p key={exhibit}>
      {m(key)} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  ));
}

export function WirelesschargeModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <CouplingEquations />
      <p>{m("losses")}</p>
      <ShareEquations />
      <Neighbours />
    </>
  );
}

export function WirelesschargeComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("closed")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A = \frac{\mu_0 I}{\pi\sqrt{m}} \sqrt{\frac{a}{r}}\; g \\[4pt] g = \left(1 - \frac{m}{2}\right) K - E \\[4pt] m = \frac{4ar}{(a + r)^2 + z^2} \end{gathered}`}
        reads={c("potential")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "T·m" },
          { tex: String.raw`\mu_0`, meaning: s("mu0"), unit: "N/A²" },
          { tex: "I", meaning: s("I"), unit: "A" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "g", meaning: s("g") },
          { tex: "K, E", meaning: s("KE") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \eta = \frac{U^2 x}{N} \\[4pt] N = (1 + x)^2 + \sigma Q^2 \\ {} + U^2 (1 + x) \\[4pt] x = \sqrt{1 + \sigma Q^2 + U^2} \end{gathered}`}
        reads={c("general")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta") },
          { tex: "U", meaning: s("U") },
          { tex: "x", meaning: s("x") },
          { tex: "N", meaning: s("N") },
          { tex: String.raw`\sigma`, meaning: s("sigma") },
          { tex: "Q", meaning: s("Q") },
        ]}
      />
      <p>{c("assumed")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function WirelesschargeTrick({ start }: { start: Setup | undefined }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-2">
          <CouplingChart start={start} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("spot")}</p>
      <p>{w("real")}</p>
    </>
  );
}
