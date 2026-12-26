import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CdrainbowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CdrainbowComputed, CdrainbowModel, CdrainbowTrick } from "./cdrainbow-sections";
import { DiscView, SideView } from "./cdrainbow-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cdrainbow";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EYE_DEG,
  figures,
  LAMP_DEG,
  PLACE_MM,
  SEEN_NM,
  TUBE_CM,
  type CdrainbowFigures,
  type Disc,
  type Setup,
} from "./simulate/cdrainbow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const DISCS: readonly Disc[] = ["cd", "dvd", "bluray"];
/** The lamp swings so far to either side, once there and back in so many seconds. */
const SWING_DEG = 60;
const SWING_S = 16;
/** Lamp and eye low over the same side: how a Blu-ray disc shows colour. */
const LOW = { disc: "bluray", lamp_deg: 60, eye_deg: 50 } as const;
/** Up to which wavelength a colour bears its name, nm; the last one from there on. */
const NAMES: readonly [number, string][] = [
  [440, "violet"],
  [490, "blue"],
  [565, "green"],
  [590, "yellow"],
  [625, "orange"],
];

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));
const nameOf = (nm: number) => NAMES.find(([upTo]) => nm < upTo)?.[1] ?? "red";
/** Where in its swing the lamp stands. */
const phaseOf = (deg: number) => Math.asin(clamp(deg / SWING_DEG, [-1, 1]));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "disc">) => settingNumber(setting, key, current[key]);
  return {
    disc: DISCS.find((disc) => disc === setting.disc) ?? current.disc,
    lamp_deg: n("lamp_deg"),
    eye_deg: n("eye_deg"),
    tube_cm: n("tube_cm"),
    place_mm: n("place_mm"),
  };
}

/**
 * The rainbow on the disc (`experiments.cdrainbow`): a disc under a light tube and the colours its track sends to the eye, from the
 * browser port (`simulate/cdrainbow.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CdrainbowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cdrainbow as CdrainbowRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cdrainbow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cdrainbow.at.disc")}</p>
          <p>{t("experiments.cdrainbow.at.you")}</p>
        </>
      }
      whatHappens={<CdrainbowModel />}
      computed={<CdrainbowComputed />}
      sweetSpot={<CdrainbowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CdrainbowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lamp swinging over the disc, for the overview. */
export function CdrainbowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cdrainbow as CdrainbowRequest | undefined;
  return start ? <CdrainbowPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: by how much the way grows from turn to turn, and which colour that makes. */
function useStatus(shown: CdrainbowFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.cdrainbow.play.status.${key}`, values);
  const n = (nm: number) => formatNumber(nm, 0, locale);
  if (!shown.track) return s("clear");
  if (shown.mirrored) return s("mirror");
  if (shown.colours.length > 0) {
    const waves = shown.colours.map(([order, nm]) =>
      s("waves", { order: n(order), nm: n(nm), colour: t(`experiments.cdrainbow.colours.${nameOf(nm)}`) }),
    );
    return s("colour", { path: n(shown.path_nm), waves: waves.join(", ") });
  }
  // Rounded, a path just short of a visible wave is not written as one.
  const [least, most] = SEEN_NM;
  if (shown.path_nm < least) return s("near", { path: n(Math.min(shown.path_nm, least - 1)) });
  return s("gap", { path: n(clamp(shown.path_nm, [most + 1, 2 * least - 1])) });
}

function CdrainbowSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cdrainbow.play.${key}`);
  const fields = [
    { key: "lamp_deg", word: "lamp", unit: "°", ends: LAMP_DEG },
    { key: "eye_deg", word: "eye", unit: "°", ends: EYE_DEG },
    { key: "place_mm", word: "place", unit: "mm", ends: PLACE_MM },
    { key: "tube_cm", word: "tube", unit: "cm", ends: TUBE_CM },
  ] as const;
  return (
    <>
      {fields.map(({ key, word, unit, ends }) => (
        <SliderField
          key={key}
          label={p(word)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={1}
          digits={0}
          hint={p(`${word}_hint`)}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, ends) })}
        />
      ))}
    </>
  );
}

function CdrainbowTiles({ shown }: { shown: CdrainbowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values: Record<string, string> = {}) => t(`experiments.cdrainbow.play.${key}`, values);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        {
          key: "pitch",
          label: p("pitch_tile"),
          value: shown.pitch_nm / 1000,
          digits: 2,
          unit: "µm",
          note: p("pitch_note", { many: formatNumber(shown.per_mm, 0, locale) }),
        },
        {
          key: "length",
          label: p("length_tile"),
          value: shown.length_km,
          digits: 2,
          unit: "km",
          note: p("length_note", { turns: formatNumber(shown.turns, 0, locale) }),
        },
        { key: "path", label: p("path_tile"), value: shown.path_nm, digits: 0, unit: "nm" },
        { key: "in", label: p("in_tile"), value: shown.in_deg, digits: 1, unit: "°", note: p("in_note") },
        { key: "out", label: p("out_tile"), value: shown.out_deg, digits: 1, unit: "°" },
        {
          key: "green",
          label: p("green_tile"),
          value: shown.green_deg,
          digits: 1,
          unit: "°",
          note: p(shown.green_deg === null ? "green_none" : "green_note"),
        },
        {
          key: "longest",
          label: p("longest_tile"),
          value: shown.longest_nm,
          digits: 0,
          unit: "nm",
          note: p("longest_note"),
        },
      ]}
    />
  );
}

function CdrainbowPlay({ start, preview = false, paused = false }: { start: CdrainbowRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [phase, setPhase] = useState(() => phaseOf(start.lamp_deg));
  const [swung, setSwung] = useState(false);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => {
    const next = phase + (dt * 2 * Math.PI) / SWING_S;
    setPhase(next);
    setSetup({ ...setup, lamp_deg: SWING_DEG * Math.sin(next) });
  });
  const go = (on: boolean) => {
    if (on) setSwung(true);
    setRunning(on);
  };
  /** The reader's own setting: the lamp stops where it is put, and swings on from there. */
  const change = (next: Setup) => {
    setRunning(false);
    setPhase(phaseOf(next.lamp_deg));
    setSetup(next);
  };

  useCheckSetting("cdrainbow", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  if (preview) return <DiscView setup={setup} marked={false} />;

  const p = (key: string) => t(`experiments.cdrainbow.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={swung} onRunningChange={go} />
          <RestartButton
            onClick={() => {
              setPhase(phaseOf(start.lamp_deg));
              setSetup(start);
            }}
            onRunningChange={go}
          />
          <Button size="sm" onClick={() => change({ ...setup, ...LOW })}>
            {p("play.low")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.disc")}
            labelPlacement="above"
            size="sm"
            value={setup.disc}
            onChange={(disc: Disc) => change({ ...setup, disc })}
            options={DISCS.map((disc) => ({ value: disc, label: p(`play.discs.${disc}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <DiscView setup={setup} marked />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SideView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("side.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {/* A reader who types an angle is not overtaken by the swinging lamp. */}
          <div className="space-y-4" onFocus={() => setRunning(false)}>
            <CdrainbowSliders setup={setup} onSetup={change} />
          </div>
          <CdrainbowTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
