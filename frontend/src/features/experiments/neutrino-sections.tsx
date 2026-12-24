/**
 * The text below the tank's play: `NeutrinoModel`, `NeutrinoComputed`, `NeutrinoTrick`.
 *
 * Apart from `neutrino-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `neutrino-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { formatPowerOfTen, TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { WallChart } from "./neutrino-views";
import { sunFlux, wall } from "./simulate/neutrino";

/** The lead and the earth: the same whatever the reader sets. */
const WALL = wall();

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.neutrino.symbols.${key}`),
    unit,
  });
  return { p: (key: string, o?: Record<string, string>) => t(`experiments.neutrino.${key}`, o), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

/** The crowd, the strike on an electron and the day's hits. */
export function NeutrinoModel() {
  const { p, symbol } = useWords();
  const energy = symbol("E", "energy", "MeV");
  const fermi = symbol("G_F", "fermi", "1/MeV²");
  const electron = symbol(String.raw`\sigma_e`, "sigma_e", "cm²");
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Phi = \frac{2\,S}{Q - Q_\nu}`}
        reads={p("model.flux")}
        symbols={[
          symbol(String.raw`\Phi`, "flux", "1/(cm²·s)"),
          symbol("S", "sunlight", "W/cm²"),
          symbol("Q", "helium", "J"),
          symbol(String.raw`Q_\nu`, "own", "J"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned}\frac{\mathrm{d}\sigma}{\mathrm{d}T} = \frac{G_F^2\,m}{2\pi}\Big[&(g_V + g_A)^2\\ &+ (g_V - g_A)^2\Big(1 - \frac{T}{E}\Big)^2\\ &- (g_V^2 - g_A^2)\,\frac{m\,T}{E^2}\Big]\end{aligned}`}
        reads={p("model.strike")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "1/MeV²"),
          symbol("T", "recoil", "MeV"),
          energy,
          symbol("m", "mass", "MeV"),
          fermi,
          symbol(String.raw`g_V,\ g_A`, "couplings"),
        ]}
      />
      <p>{p("model.strike_numbers")}</p>
      <Equation
        tex={String.raw`R = \Phi_B\,N_e\,\overline{\sigma_e}\,t`}
        reads={p("model.day")}
        symbols={[
          symbol("R", "hits"),
          symbol(String.raw`\Phi_B`, "fast_flux", "1/(cm²·s)"),
          symbol("N_e", "electrons"),
          symbol(String.raw`\overline{\sigma_e}`, "mean_sigma", "cm²"),
          symbol("t", "time", "s"),
        ]}
      />
      <p>{p("model.day_numbers")}</p>
      <Equation
        tex={String.raw`a = P + (1 - P)\,\frac{\overline{\sigma_\mu}}{\overline{\sigma_e}}`}
        reads={p("model.change")}
        symbols={[
          symbol("a", "kept"),
          symbol("P", "survive"),
          symbol(String.raw`\overline{\sigma_\mu}`, "mean_other", "cm²"),
          symbol(String.raw`\overline{\sigma_e}`, "mean_sigma", "cm²"),
        ]}
      />
      <p>{p("model.change_numbers")}</p>
      <Equation
        tex={String.raw`\begin{aligned}\frac{I}{I_0} &= e^{-n\,\sigma\,x}\\ \sigma &= \frac{G_F^2}{4\pi}\,Q_W^2\,E^2 + Z\,\sigma_e\end{aligned}`}
        reads={p("model.wall")}
        symbols={[
          symbol("I,\\ I_0", "through"),
          symbol("n", "atoms", "1/cm³"),
          symbol("x", "thickness", "cm"),
          fermi,
          symbol("Q_W", "charge"),
          energy,
          symbol("Z", "protons"),
          electron,
        ]}
      />
      <p>{p("model.wall_numbers")}</p>
      <p>{p("model.real")}</p>
    </>
  );
}

export function NeutrinoComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.mean")}</p>
      <p>{p("computed.hours")}</p>
      <Equation
        tex={String.raw`P(k) = \frac{\lambda^k}{k!}\,e^{-\lambda}`}
        reads={p("computed.poisson")}
        symbols={[symbol("P(k)", "chance"), symbol("k", "count"), symbol(String.raw`\lambda`, "due")]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function NeutrinoTrick() {
  const { p } = useWords();
  const locale = useLocale();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>
        {p("sweet.wall", {
          lead: formatNumber(WALL.common_half_ly, 1, locale),
          flux: formatPowerOfTen(sunFlux(), { locale }),
          strikes: formatNumber(WALL.earth_strikes, 1, locale),
        })}
      </p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <WallChart wall={WALL} />
        <figcaption className="text-center text-caption text-muted">{p("lead.caption")}</figcaption>
      </figure>
      <p>{p("sweet.sun")}</p>
      <Linked text={p("sweet.cherenkov")} exhibit="cherenkov" />
      <Linked text={p("sweet.fusion")} exhibit="fusion" />
      <Linked text={p("sweet.shielding")} exhibit="shielding" />
    </>
  );
}
