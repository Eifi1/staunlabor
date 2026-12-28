/**
 * The text below the play of the page `feedbackhowl`: `FeedbackhowlModel`, `FeedbackhowlComputed`, `FeedbackhowlTrick`. The page holds
 * the state and the play, `feedbackhowl-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.feedbackhowl.${part}.${key}`);
}

/** The exhibits beside this one, each with a sentence and its link. */
function Neighbours() {
  const { t } = useTranslation();
  const m = useWords("model");
  const links: [Exhibit, string][] = [
    ["reverb", "to_reverb"],
    ["microphone", "to_microphone"],
    ["loudspeaker", "to_loudspeaker"],
    ["silence", "to_silence"],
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

export function FeedbackhowlModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  const turn = { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" };
  const distance = { tex: "d", meaning: s("d"), unit: "m" };
  const gain = { tex: "G", meaning: s("G"), unit: "dB" };
  return (
    <>
      <p>{m("loop")}</p>
      <Equation
        tex={String.raw`f_n = \frac{n}{\tau}, \quad \tau = \frac{d}{c}`}
        reads={m("fits")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          turn,
          distance,
          { tex: "c", meaning: s("c"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`G = V - 20 \lg \frac{d}{1\ \mathrm{m}} + R - B`}
        reads={m("gain")}
        symbols={[
          gain,
          { tex: "V", meaning: s("V"), unit: "dB" },
          distance,
          { tex: "R", meaning: s("R"), unit: "dB" },
          { tex: "B", meaning: s("B"), unit: "dB" },
          { tex: String.raw`\lg`, meaning: s("lg") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`r = \frac{G}{\tau}`}
        reads={m("rate")}
        symbols={[{ tex: "r", meaning: s("r"), unit: "dB/s" }, gain, turn]}
      />
      <p>{m("limit")}</p>
      <p>{m("real")}</p>
      <p>{m("names")}</p>
      <Neighbours />
    </>
  );
}

export function FeedbackhowlComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("source")}</p>
      <Equation
        tex={String.raw`R = 20 \lg \frac{1 + \cos\theta}{2}`}
        reads={c("pattern")}
        symbols={[
          { tex: "R", meaning: s("R"), unit: "dB" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\lg`, meaning: s("lg") },
        ]}
      />
      <Equation
        tex={String.raw`B = 6\ \mathrm{dB} \cdot \left(\log_2 \frac{f}{F}\right)^2`}
        reads={c("fall")}
        symbols={[
          { tex: "B", meaning: s("B"), unit: "dB" },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "F", meaning: s("F"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} L_n &= -60\ \mathrm{dB} + k\,G_n - D \\ D &= \max(0,\ k\,G_{\mathrm{max}} - 60\ \mathrm{dB}) \end{aligned}`}
        reads={c("levels")}
        symbols={[
          { tex: "L_n", meaning: s("Ln"), unit: "dB" },
          { tex: "k", meaning: s("k") },
          { tex: "G_n", meaning: s("Gn"), unit: "dB" },
          { tex: String.raw`G_{\mathrm{max}}`, meaning: s("Gmax"), unit: "dB" },
          { tex: String.raw`D`, meaning: s("D"), unit: "dB" },
        ]}
      />
      <p>{c("chosen")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function FeedbackhowlTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("answer")}</p>
      <p>{w("winner")}</p>
      <p>{w("moves")}</p>
      <p>{w("cures")}</p>
    </>
  );
}
