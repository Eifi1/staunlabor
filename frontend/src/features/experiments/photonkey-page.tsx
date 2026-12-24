import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PhotonkeyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/photonkey";
import { ExhibitFrame } from "./exhibit-frame";
import { PhotonkeyComputed, PhotonkeyModel, PhotonkeyTrick } from "./photonkey-sections";
import { SceneView, TableView } from "./photonkey-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  aloud,
  ERROR_LIMIT,
  figures,
  FILTERS,
  flash,
  LEAST_COMPARED,
  MOST_COMPARED,
  MOST_NOISE_PCT,
  SLANT_DEG,
  tally,
  type Choice,
  type Filter,
  type PhotonkeyFigures,
  type Setup,
  type Tally,
} from "./simulate/photonkey";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The photons of a run, how many a second, how many the button sends, and how many the
 *  overview's picture shows before it starts over. */
const MOST = 600;
const RATE = 0.7;
const BURST = 50;
const PREVIEW = 24;
/** The part of a photon's turn it is on its way; for the rest its reading stands. A half, which
 *  a number of photons plus it holds exactly. */
const FLY = 0.5;
const HANDS = ["upright", "slanted", "pass"] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The run's clock counts photons: whole ones gone by, and how far the turn of the next is. */
const shareOf = (clock: number) => Math.min(1, (clock - Math.floor(clock)) / FLY);
const landedOf = (clock: number) => Math.floor(clock) + (shareOf(clock) >= 1 ? 1 : 0);
/** The clock at the moment photon number `count` has arrived. */
const clockAt = (count: number) => count - 1 + FLY;

function startOf(start: PhotonkeyRequest): Setup {
  const { read_pct, filter, filter_deg, noise_pct, compared } = start;
  return { read_pct, filter, filter_deg, noise_pct, compared };
}

/** The set-up a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "read_pct" | "filter_deg" | "noise_pct" | "compared") => settingNumber(setting, key, current[key]);
  return {
    read_pct: n("read_pct"),
    filter: (setting.filter as Filter | undefined) ?? current.filter,
    filter_deg: n("filter_deg"),
    noise_pct: n("noise_pct"),
    compared: n("compared"),
  };
}

/**
 * The eavesdropper who gives herself away (`experiments.photonkey`): a key sent in single
 * photons, read on the way, from the browser port (`simulate/photonkey.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PhotonkeyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.photonkey as PhotonkeyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="photonkey"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.photonkey.at.photons")}</p>
          <p>{t("experiments.photonkey.at.crosses")}</p>
          <p>{t("experiments.photonkey.at.you")}</p>
        </>
      }
      whatHappens={<PhotonkeyModel />}
      computed={<PhotonkeyComputed />}
      sweetSpot={<PhotonkeyTrick />}
    >
      {start ? <PhotonkeyPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** Photon after photon, the listener reading each, for the overview. */
export function PhotonkeyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.photonkey as PhotonkeyRequest | undefined;
  return start ? <PhotonkeyPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the comparison says so far, and what Anna and Ben make of it. */
function useStatus(setup: Setup, now: Tally): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { sent, compared, wrong } = now;
  const s = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.photonkey.play.status.${key}`, { compared: formatNumber(compared, 0, locale), ...values });
  if (sent === 0) return s("none");
  if (compared === 0) return s("waiting", { sent: formatNumber(sent, 0, locale) });
  if (wrong === 0) {
    const odds = (4 / 3) ** compared;
    return s("clean", { odds: formatNumber(rounded(odds), odds < 10 ? 1 : 0, locale) });
  }
  const values = { wrong: formatNumber(wrong, 0, locale), rate: formatNumber((100 * wrong) / compared, 1, locale) };
  if (setup.noise_pct === 0) return s("caught", values);
  return s(wrong / compared > ERROR_LIMIT ? "high" : "low", values);
}

/** Three digits: more would say more than anyone needs of one case in thousands. */
const rounded = (v: number) => Number(v.toPrecision(3));

/** The next photon by hand: read with either cross, or let pass. */
function HandButtons({ onRead, disabled }: { onRead: (choice: Choice) => void; disabled: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.photonkey.play.${key}`);
  return (
    <div role="group" aria-label={p("hand")} className="space-y-1.5">
      <p className="text-sm font-medium">{p("hand")}</p>
      <div className="flex flex-wrap gap-2">
        {HANDS.map((choice) => (
          <Button key={choice} variant="secondary" size="sm" disabled={disabled} onClick={() => onRead(choice)}>
            {p(`hands.${choice}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The figures under the sliders: by the theory, for the set-up. */
function PhotonkeyTiles({ shown }: { shown: PhotonkeyFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.photonkey.play.${key}`);
  const once = 1 / shown.unseen;
  return (
    <Figures
      title={p("theory")}
      tiles={[
        { key: "error", label: p("error"), value: 100 * shown.error, digits: 1, unit: "%" },
        { key: "once", label: p("once"), value: rounded(once), digits: once < 10 ? 1 : 0, unit: p("tries") },
        { key: "learned", label: p("learned"), value: shown.learned_bits, digits: 2, unit: p("bit") },
        { key: "key_left", label: p("key_left"), value: 100 * shown.key_left, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The listener's filter, how much she reads, the line's own faults and how much is compared. */
function PhotonkeyControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.photonkey.play.${key}`);
  const slider = (
    key: "read_pct" | "filter_deg" | "noise_pct" | "compared",
    range: { min: number; max: number; step: number; digits: number; unit: string; marks?: number[] },
  ) => (
    <SliderField
      label={p(key)}
      hint={p(`${key}_hint`)}
      value={setup[key]}
      onChange={(v) => onSetup({ ...setup, [key]: clamp(v, range.min, range.max) })}
      {...range}
    />
  );
  return (
    <>
      <ToggleGroup
        label={p("filter")}
        labelPlacement="above"
        size="sm"
        value={setup.filter}
        onChange={(filter: Filter) => onSetup({ ...setup, filter })}
        options={FILTERS.map((value) => ({ value, label: p(`filters.${value}`) }))}
      />
      {setup.filter === "fixed" &&
        slider("filter_deg", { min: 0, max: SLANT_DEG, step: 0.5, digits: 1, unit: "°", marks: [22.5] })}
      {slider("read_pct", { min: 0, max: 100, step: 5, digits: 0, unit: "%" })}
      {slider("compared", { min: LEAST_COMPARED, max: MOST_COMPARED, step: 1, digits: 0, unit: "" })}
      {slider("noise_pct", { min: 0, max: MOST_NOISE_PCT, step: 0.5, digits: 1, unit: "%", marks: [11] })}
    </>
  );
}

function PhotonkeyPlay({ start, preview = false, paused = false }: { start: PhotonkeyRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(() => startOf(start));
  const [clock, setClock] = useState(0);
  const [run, setRun] = useState(0);
  // The photons the visitor read by hand or let pass, by their number.
  const [hands, setHands] = useState<Record<number, Choice>>({});

  const shown = useMemo(() => figures(setup), [setup]);
  const seed = start.seed + run;
  const landed = landedOf(clock);
  const flashes = useMemo(
    () => Array.from({ length: landed }, (_, i) => flash(setup, seed, i, hands[i])),
    [setup, seed, landed, hands],
  );
  const told = useMemo(() => aloud(setup, flashes), [setup, flashes]);
  const status = useStatus(setup, tally(setup, flashes));
  const over = landed >= MOST;
  const now = Math.floor(clock);
  const seen = clock > 0 ? (flashes.at(now) ?? flash(setup, seed, now, hands[now])) : null;

  useFrameLoop(running && !over, (dt) => {
    const next = clock + dt * RATE;
    setClock(preview && next > PREVIEW ? 0 : Math.min(next, clockAt(MOST)));
  });

  /** No photon sent yet; with `others`, other ones than before. */
  const clear = (others: boolean) => {
    setClock(0);
    setHands({});
    if (others) setRun(run + 1);
  };
  const change = (next: Setup) => {
    setSetup(next);
    clear(false);
  };
  /** The next photon by hand; one still on its way to the listener is that one. */
  const read = (choice: Choice) => {
    const share = shareOf(clock);
    const index = share >= 0.5 && share < 1 ? now + 1 : landed;
    setRunning(false);
    setHands({ ...hands, [index]: choice });
    setClock(clockAt(index + 1));
  };

  // A check case's "Set it up": its listener, its line and how many bits are compared.
  useCheckSetting("photonkey", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView flash={seen} share={shareOf(clock)} told={told} places={setup.compared} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.photonkey.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) clear(true);
              setRunning(on);
            }}
            started={clock > 0 && !over}
          />
          <RestartButton onClick={() => clear(true)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            onClick={() => setClock(clockAt(Math.min(MOST, landed + BURST)))}
          >
            {p("burst", { photons: formatNumber(BURST, 0, locale) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TableView flashes={flashes} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.photonkey.table.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HandButtons onRead={read} disabled={over} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <PhotonkeyControls setup={setup} onSetup={change} />
          <PhotonkeyTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
