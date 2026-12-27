import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/zircon";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  meanLeadAgeMyr,
  OLDEST_MYR,
  sample,
  SAMPLES,
  YOUNGEST_MYR,
  type SampleName,
  type Setup,
  type ZirconFigures,
} from "./simulate/zircon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { ZirconComputed, ZirconModel, ZirconTrick } from "./zircon-sections";
import { ClocksView, ConcordiaView, type Looked } from "./zircon-views";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.zircon.play.status",
  widest: {
    line: { younger: "0'000" },
    agree: { n: "0'000" },
  },
};

/** A crystal grows from its birth to today in so many seconds. */
const LIFE_S = 8;
/** The preview begins with a crystal this old, 10⁶ years, holds the end so long and begins again, s. */
const PREVIEW = { from: 1000, holds: 3 } as const;
/** Two clocks this close, 10⁶ years, agree: the readings are whole millions of years. */
const AGREE_MYR = 1;

type CrystalName = Looked["crystal"];
const CRYSTALS: readonly CrystalName[] = ["own", "jackhills", "vermont"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const aged = (s: Setup, seconds: number): Setup => ({
  ...s,
  now_myr: Math.max(0, s.now_myr - (s.age_myr * seconds) / LIFE_S),
});

type Say = (key: string, o?: Record<string, string>) => string;

/** A whole number of millions of years; never "−0". */
const whole = (myr: number, locale: string) => formatNumber(Math.round(myr) || 0, 0, locale);

/**
 * A clock made of two clocks (`experiments.zircon`): a zircon crystal growing old, with two
 * kinds of uranium turning into lead, a loss of lead on the way, and two measured crystals.
 * From the browser port (`simulate/zircon.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function ZirconPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.zircon as Setup | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="zircon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.zircon.at.crystal")}</p>
          <p>{t("experiments.zircon.at.clocks")}</p>
          <p>{t("experiments.zircon.at.loss")}</p>
        </>
      }
      whatHappens={<ZirconModel />}
      computed={<ZirconComputed />}
      sweetSpot={<ZirconTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ZirconPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

const momentOf = (p: Say, s: Setup, locale: string) => p("moment", { n: whole(s.age_myr - s.now_myr, locale) });

/** The crystal growing old, losing lead on the way, its clocks parting, again and again, for the overview. */
export function ZirconPreview({ paused }: PreviewProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const start = defaults.data.zircon as Setup;
  const round = LIFE_S * (1 - PREVIEW.from / start.age_myr) + PREVIEW.holds;
  const setup = aged({ ...start, now_myr: start.age_myr - PREVIEW.from }, clock % round);
  const p: Say = (key, o) => t(`experiments.zircon.play.${key}`, o);
  return <ClocksView shown={figures(setup)} moment={momentOf(p, setup, locale)} />;
}

/** What the reader is told of his own crystal: whether the clocks agree, whether they are right, what the line says. */
function ownStatus(p: Say, setup: Setup, shown: ZirconFigures, locale: string): string {
  const passed = setup.age_myr - setup.now_myr;
  const says = { first: whole(shown.age_238_myr, locale), second: whole(shown.age_235_myr, locale) };
  if (passed < AGREE_MYR) return p("status.born");
  if (Math.abs(shown.age_238_myr - shown.age_235_myr) < AGREE_MYR) {
    const right = Math.abs(shown.age_238_myr - passed) < AGREE_MYR;
    return p(right ? "status.agree" : "status.fooled", { n: says.second, age: whole(passed, locale) });
  }
  if (shown.older_myr === null || shown.younger_myr === null) return p("status.apart", says);
  const line = { older: whole(shown.older_myr, locale), younger: whole(shown.younger_myr, locale) };
  const recent = shown.younger_myr < AGREE_MYR;
  return [p("status.apart", says), p(recent ? "status.line_now" : "status.line", line)].join(" ");
}

function statusOf(p: Say, looked: Looked, shown: ZirconFigures, locale: string): string {
  if (looked.crystal === "own") return ownStatus(p, looked.setup, shown, locale);
  return p(`status.${looked.crystal}`, {
    n: String(looked.spot + 1),
    first: whole(shown.age_238_myr, locale),
    second: whole(shown.age_235_myr, locale),
    lead: whole(shown.age_lead_myr, locale),
    mean: whole(meanLeadAgeMyr(looked.crystal), locale),
    older: whole(shown.older_myr ?? 0, locale),
  });
}

function ZirconReadings({ shown }: { shown: ZirconFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.zircon.play.${key}`);
  const age = (key: string, myr: number | null): Tile => ({
    key,
    label: p(key),
    value: myr === null ? null : Math.round(myr) || 0,
    digits: 0,
    unit: myr === null ? undefined : p("myr"),
    note: myr === null ? p("no_line") : myr < -0.5 ? p("future") : undefined,
  });
  return (
    <Figures
      tiles={[
        age("first", shown.age_238_myr),
        age("second", shown.age_235_myr),
        age("leads", shown.age_lead_myr),
        age("older", shown.older_myr),
        age("younger", shown.younger_myr),
        { key: "left", label: p("left"), value: 100 * shown.left_235, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** The crystal to look at, and of a measured one the spot. */
function ZirconChoices({
  looked,
  onCrystal,
  onSpot,
}: {
  looked: Looked;
  onCrystal: (crystal: CrystalName) => void;
  onSpot: (spot: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.zircon.play.${key}`);
  return (
    <>
      <ToggleGroup<CrystalName>
        label={p("crystal")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={looked.crystal}
        onChange={onCrystal}
        options={CRYSTALS.map((name) => ({ value: name, label: p(`crystals.${name}`) }))}
      />
      {looked.crystal !== "own" && (
        <ToggleGroup<string>
          label={p("spot")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={String(looked.spot)}
          onChange={(spot) => onSpot(Number(spot))}
          options={SAMPLES[looked.crystal].map((_, k) => ({ value: String(k), label: String(k + 1) }))}
        />
      )}
    </>
  );
}

/** The reader's crystal: how old, when it lost lead, and how much. Each looks at it today. */
function ZirconSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.zircon.play.${key}`);
  const set = (change: Partial<Setup>) => onSetup({ ...setup, now_myr: 0, ...change });
  return (
    <>
      <SliderField
        label={p("age")}
        unit={p("myr")}
        value={setup.age_myr}
        min={YOUNGEST_MYR}
        max={OLDEST_MYR}
        step={10}
        digits={0}
        hint={p("age_hint")}
        onChange={(v) => {
          const age_myr = clamp(v, YOUNGEST_MYR, OLDEST_MYR);
          set({ age_myr, loss_myr: Math.min(setup.loss_myr, age_myr) });
        }}
      />
      <SliderField
        label={p("loss")}
        unit={p("myr")}
        value={setup.loss_myr}
        min={0}
        max={setup.age_myr}
        step={10}
        digits={0}
        hint={p("loss_hint")}
        onChange={(v) => set({ loss_myr: clamp(v, 0, setup.age_myr) })}
      />
      <SliderField
        label={p("lost")}
        unit="%"
        value={100 * setup.lost}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("lost_hint")}
        onChange={(v) => set({ lost: clamp(v, 0, 100) / 100 })}
      />
    </>
  );
}

function ZirconPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState(start);
  const [measured, setMeasured] = useState<{ crystal: SampleName; spot: number } | null>(null);
  const looked: Looked = measured ?? { crystal: "own", setup };
  const shown = measured ? sample(measured.crystal, measured.spot) : figures(setup);
  const growing = running && !measured && setup.now_myr > 0;

  useFrameLoop(growing, (dt) => setSetup((s) => aged(s, dt)));

  const set = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };
  const choose = (crystal: CrystalName, spot = 0) => {
    setRunning(false);
    setMeasured(crystal === "own" ? null : { crystal, spot });
  };
  const born = () => setSetup((s) => ({ ...s, now_myr: s.age_myr }));

  // A check case's "Set it up": a measured spot, or the reader's own crystal as it is today.
  useCheckSetting("zircon", (setting) => {
    const crystal = CRYSTALS.find((name) => name === setting.crystal) ?? "own";
    choose(crystal, settingNumber(setting, "spot", 0));
    if (crystal === "own") {
      set({
        age_myr: settingNumber(setting, "age_myr", setup.age_myr),
        loss_myr: settingNumber(setting, "loss_myr", setup.loss_myr),
        lost: settingNumber(setting, "lost", setup.lost),
        now_myr: 0,
      });
    }
    return true;
  });

  const p: Say = (key, o) => t(`experiments.zircon.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        measured ? undefined : (
          <>
            <RunPauseButton
              running={growing}
              onRunningChange={(on) => {
                if (on && setup.now_myr <= 0) born();
                setRunning(on);
              }}
              started={setup.now_myr > 0}
            />
            <RestartButton onClick={born} onRunningChange={setRunning} />
          </>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ZirconChoices
            looked={looked}
            onCrystal={(crystal) => choose(crystal)}
            onSpot={(spot) => choose(looked.crystal, spot)}
          />
          <StatusLine room={ROOM} className="min-h-16 text-sm font-medium text-primary">
            {statusOf(p, looked, shown, locale)}
          </StatusLine>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ClocksView
              shown={shown}
              moment={measured ? p(`crystals.${measured.crystal}`) : momentOf(p, setup, locale)}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ConcordiaView looked={looked} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.zircon.chart.${measured ? "caption_measured" : "caption_own"}`)}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {!measured && <ZirconSliders setup={setup} onSetup={set} />}
          <ZirconReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
