import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, formatPowerOfTen, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BetadecayRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BetadecayComputed, BetadecayModel, BetadecayTrick } from "./betadecay-sections";
import { digitsOf, EndChart, SceneView, SpectrumChart } from "./betadecay-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/betadecay";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  energies,
  figures,
  MASS_EV,
  MOST_DECAYS,
  NUCLEI,
  spectrum,
  type BetaFigures,
  type Decay,
  type Nucleus,
  type Partner,
} from "./simulate/betadecay";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.betadecay.play.status",
  widest: {
    shared: { count: "000", last: "0'000.0", gone: "0'000.0" },
  },
};

const KINDS = Object.keys(NUCLEI) as Nucleus[];
const PARTNERS: readonly Partner[] = ["shared", "alone"];
/** The decays a second, the share of that time a track grows, and how many the button adds. */
const RATE = 2;
const GROWS = 0.5;
const MANY = 100;
/** The overview begins with these decays and goes back to them. */
const PREVIEW = { from: 200, to: 260 } as const;

const clamp = (v: number, [lo, hi]: readonly number[]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Decay, setting: CheckSetting): Decay {
  return {
    ...current,
    nucleus: KINDS.find((nucleus) => nucleus === setting.nucleus) ?? current.nucleus,
    partner: PARTNERS.find((partner) => partner === setting.partner) ?? current.partner,
    mass_ev: settingNumber(setting, "mass_ev", current.mass_ev),
  };
}

/**
 * The energy that was missing (`experiments.betadecay`): nuclei decay one by one, each electron with another energy,
 * from the browser port (`simulate/betadecay.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function BetadecayPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.betadecay as BetadecayRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="betadecay"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.betadecay.at.nucleus")}</p>
          <p>{t("experiments.betadecay.at.expected")}</p>
          <p>{t("experiments.betadecay.at.page")}</p>
        </>
      }
      whatHappens={<BetadecayModel />}
      computed={<BetadecayComputed />}
      sweetSpot={<BetadecayTrick />}
    >
      {start ? <BetadecayPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** Radium E decaying, for the overview. */
export function BetadecayPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.betadecay as BetadecayRequest | undefined;
  return start ? <BetadecayPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the last electron got, and what is missing. */
function useStatus(seen: readonly number[], setup: Decay, end: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (kev: number) => formatNumber(kev, digitsOf(end), locale);
  const last = seen.at(-1);
  const key = last === undefined ? "none" : setup.partner;
  return t(`experiments.betadecay.play.status.${key}`, {
    end: n(end),
    count: formatNumber(seen.length, 0, locale),
    last: n(last ?? 0),
    gone: n(end - (last ?? 0)),
  });
}

/** The nucleus, and whether the electron flies alone, above the views. */
function BetadecayChoices({ setup, onSetup }: { setup: Decay; onSetup: (next: Decay) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.betadecay.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("nucleus")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.nucleus}
        onChange={(nucleus: Nucleus) => onSetup({ ...setup, nucleus })}
        options={KINDS.map((value) => ({ value, label: p(`nuclei.${value}`) }))}
      />
      <ToggleGroup
        label={p("partner")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.partner}
        onChange={(partner: Partner) => onSetup({ ...setup, partner })}
        options={PARTNERS.map((value) => ({ value, label: p(`partners.${value}`) }))}
      />
    </div>
  );
}

/** The figures by the theory, and the mean of the decays so far. */
function BetadecayTiles({ shown, seen }: { shown: BetaFigures; seen: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.betadecay.play.${key}`, o);
  const digits = digitsOf(shown.end_kev);
  const mean = seen.length ? seen.reduce((all, kev) => all + kev, 0) / seen.length : null;
  return (
    <>
      <Figures
        tiles={[
          { key: "end", label: p("tiles.end"), value: shown.end_kev, digits, unit: "keV" },
          { key: "heat", label: p("tiles.heat"), value: mean, digits, unit: "keV" },
          { key: "mean", label: p("tiles.mean"), value: shown.mean_kev, digits, unit: "keV" },
          { key: "missing", label: p("tiles.missing"), value: 100 * shown.missing, digits: 0, unit: "%" },
        ]}
      />
      {shown.last_ev < 1 && (
        <p className="text-sm">
          {shown.last_ev > 0 ? p("last_ev", { share: formatPowerOfTen(shown.last_ev, { locale }) }) : p("last_ev_none")}
        </p>
      )}
    </>
  );
}

function BetadecayPlay({ start, preview = false, paused = false }: { start: BetadecayRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Decay>(start);
  /** The decays so far; its fraction is how far the newest has got. Whole after a button: its tracks stand. */
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);

  const { nucleus, partner } = setup;
  const shown = useMemo(() => figures(setup), [setup]);
  const all = useMemo(() => energies(setup, MOST_DECAYS), [setup]);
  const curve = useMemo(() => (partner === "shared" ? spectrum(nucleus) : null), [nucleus, partner]);
  const count = Math.min(MOST_DECAYS, Math.ceil(clock));
  const seen = useMemo(() => all.slice(0, count), [all, count]);
  const status = useStatus(seen, setup, shown.end_kev);
  const over = clock >= MOST_DECAYS;
  const grown = count === clock ? 1 : Math.min(1, (clock - Math.floor(clock)) / GROWS);

  useFrameLoop(running && !over, (dt) => {
    const next = clock + dt * RATE;
    setClock(preview && next > PREVIEW.to ? PREVIEW.from : Math.min(MOST_DECAYS, next));
  });

  /** Other nuclei: the counting begins anew. The neutrino's mass changes nothing one could count here. */
  const change = (next: Decay) => {
    if (next.nucleus !== nucleus || next.partner !== partner) setClock(0);
    setSetup(next);
  };
  /** Other decays than before, from the first on. */
  const again = () => {
    setClock(0);
    setSetup({ ...setup, seed: setup.seed + 1 });
  };
  const more = (decays: number) => {
    setRunning(false);
    setClock(Math.min(MOST_DECAYS, count + decays));
  };

  // A check case's "Set it up": its nucleus and the neutrino's mass, a hundred decays counted.
  useCheckSetting("betadecay", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setRunning(false);
    setClock(MANY);
    return true;
  });

  const scene = <SceneView energies={seen} end={shown.end_kev} grown={grown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.betadecay.play.${key}`);
  const plus = (decays: number, name: string) => (
    <Button variant="secondary" size="sm" disabled={over} aria-label={p(name)} onClick={() => more(decays)}>
      +{formatNumber(decays, 0, locale)}
    </Button>
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) again();
              setRunning(on);
            }}
            started={clock > 0 && !over}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
          {plus(1, "one")}
          {plus(MANY, "many")}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <BetadecayChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpectrumChart energies={seen} spectrum={curve} end={shown.end_kev} heat={nucleus === "radium"} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.betadecay.chart.caption")}
              {nucleus === "radium" && ` ${t("experiments.betadecay.chart.caption_heat")}`}
            </figcaption>
          </figure>
          {partner === "shared" && (
            <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
              <EndChart mass={setup.mass_ev} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.betadecay.end.caption")}
              </figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <SliderField
            label={p("mass")}
            unit="eV"
            value={setup.mass_ev}
            min={MASS_EV[0]}
            max={MASS_EV[1]}
            step={0.05}
            digits={2}
            marks={[0.45]}
            disabled={partner === "alone"}
            hint={p("mass_hint")}
            onChange={(v) => change({ ...setup, mass_ev: clamp(v, MASS_EV) })}
          />
          <BetadecayTiles shown={shown} seen={seen} />
        </div>
      </div>
    </WidgetCard>
  );
}
