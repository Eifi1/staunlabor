import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { DecaychainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/decaychain";
import { DecaychainComputed, DecaychainModel, DecaychainTrick } from "./decaychain-sections";
import { ChainView, CourseView, useTimeUnit } from "./decaychain-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CHAIN, END, SECONDS, course, figures, type Sample, type SampleFigures } from "./simulate/decaychain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.decaychain.play.status",
  widest: {
    untouched: { name: "000'000" },
    left: { p: "00.00" },
  },
};

/** The stations a sample can be made of on this page: uranium-238, radium-226, radon-222, lead-210. */
const BEGINNINGS = [0, 5, 6, 11] as const;
/** Time runs so many powers of ten a second. */
const DECADES_PER_S = 1;
/** From this share on "practically all", below that one "hardly any". */
const ALL = 0.9999;
const HARDLY = 0.001;

const within = (seconds: number) => Math.min(SECONDS[1], Math.max(SECONDS[0], seconds));

/**
 * Fourteen steps to lead (`experiments.decaychain`): a pure sample ages from ten seconds to ten billion years and its
 * daughters come into step, from the browser port (`simulate/decaychain.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function DecaychainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.decaychain as DecaychainRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="decaychain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.decaychain.at.stone")}</p>
          <p>{t("experiments.decaychain.at.page")}</p>
        </>
      }
      whatHappens={<DecaychainModel />}
      computed={<DecaychainComputed />}
      sweetSpot={<DecaychainTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DecaychainPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Uranium ageing from a year on, for the overview. */
export function DecaychainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.decaychain as DecaychainRequest | undefined;
  return start ? <DecaychainPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The sample's age as a number and its unit; one decimal below ten. */
function useAge(seconds: number) {
  const { size, unit } = useTimeUnit()(seconds);
  const value = seconds / size;
  return { size, unit, value, digits: value < 9.95 ? 1 : 0 };
}

/** What the reader is told: the sample's age, what is left of its first atoms, and which daughters are in step. */
function useStatus({ first, seconds }: Sample, shown: SampleFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const age = useAge(seconds);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.decaychain.play.status.${key}`, values);
  const name = CHAIN[first].name;
  const left = shown.atoms[first];
  const told = [s("age", { time: `${formatNumber(age.value, age.digits, locale)}\u00a0${age.unit}` })];
  if (left < HARDLY) {
    const lead = shown.atoms[CHAIN.length];
    told.push(s("gone", { name }));
    told.push(lead > 1 - HARDLY ? s("lead") : s("most", { most: CHAIN[shown.most]?.name ?? END }));
  } else {
    const p = formatSig(100 * left, locale, 4);
    told.push(left > ALL ? s("untouched", { name }) : s("left", { name, p }));
    const daughters = CHAIN.length - 1 - first;
    const n = formatNumber(daughters, 0, locale);
    const k = formatNumber(shown.in_step, 0, locale);
    told.push(shown.in_step === daughters ? s("all", { name, n }) : s("some", { name, k, n }));
  }
  return told.join(" ");
}

function AgeSlider({ seconds, onSeconds }: { seconds: number; onSeconds: (next: number) => void }) {
  const { t } = useTranslation();
  const { size, unit, value, digits } = useAge(seconds);
  return (
    <SliderField
      label={t("experiments.decaychain.play.age")}
      unit={unit}
      value={value}
      min={SECONDS[0] / size}
      max={SECONDS[1] / size}
      step={0.1}
      digits={digits}
      log
      hint={t("experiments.decaychain.play.age_hint")}
      onChange={(v) => onSeconds(v * size)}
    />
  );
}

function SampleTiles({ first, shown }: { first: number; shown: SampleFigures }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.decaychain.play.${key}`, values);
  return (
    <Figures
      tiles={[
        {
          key: "left",
          label: p("left", { name: CHAIN[first].name }),
          value: 100 * shown.atoms[first],
          digits: 2,
          unit: "%",
        },
        { key: "lead", label: p("lead"), value: 100 * shown.atoms[CHAIN.length], digits: 2, unit: "%" },
        { key: "total", label: p("total"), value: shown.total, digits: 2, unit: "×" },
      ]}
    />
  );
}

function BeginningChoice({ first, onFirst }: { first: number; onFirst: (next: number) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.decaychain.play.beginning")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={String(first)}
      onChange={(v: string) => onFirst(Number(v))}
      options={BEGINNINGS.map((i) => ({ value: String(i), label: CHAIN[i].name }))}
    />
  );
}

function DecaychainPlay({ start, preview = false, paused = false }: { start: Sample } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [sample, setSample] = useState<Sample>({ first: start.first, seconds: start.seconds });
  const { first, seconds } = sample;
  const shown = useMemo(() => figures({ first, seconds }), [first, seconds]);
  const moments = useMemo(() => course(first), [first]);
  const status = useStatus(sample, shown);
  const ended = seconds >= SECONDS[1];
  const ageing = running && (preview || !ended);

  useFrameLoop(ageing, (dt) =>
    setSample((s) => ({
      first: s.first,
      // The preview begins again at the end; on the page the sample rests there.
      seconds: preview && s.seconds >= SECONDS[1] ? SECONDS[0] : within(s.seconds * 10 ** (DECADES_PER_S * dt)),
    })),
  );

  // A check case's "Set it up": what the sample is made of and its age.
  useCheckSetting("decaychain", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSample({
      first: Math.min(CHAIN.length - 2, Math.max(0, Math.round(settingNumber(setting, "first", first)))),
      seconds: within(settingNumber(setting, "seconds", seconds)),
    });
    return true;
  });

  const chain = <ChainView first={first} shown={shown} />;
  if (preview) return chain;

  const p = (key: string) => t(`experiments.decaychain.play.${key}`);
  const run = (on: boolean) => {
    if (on && ended) setSample({ first, seconds: SECONDS[0] });
    setRunning(on);
  };
  const fresh = (next: number) => setSample({ first: next, seconds: SECONDS[0] });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={ageing} onRunningChange={run} started={seconds > SECONDS[0] && !ended} />
          <RestartButton onClick={() => fresh(first)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <BeginningChoice first={first} onFirst={fresh} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {chain}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <CourseView first={first} moments={moments} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("course_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AgeSlider
            seconds={seconds}
            onSeconds={(next) => {
              setRunning(false);
              setSample({ first, seconds: within(next) });
            }}
          />
          <StatusLine room={ROOM}>{status}</StatusLine>
          <SampleTiles first={first} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
