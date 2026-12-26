import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CablestayRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CablestayComputed, CablestayModel, CablestayTrick } from "./cablestay-sections";
import { BridgeView, forceText } from "./cablestay-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cablestay";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, stays, type Setup } from "./simulate/cablestay";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the road to a side and the pylon above it, m; cables to a side; how far they are spread, %. */
const ARM = { min: 50, max: 300, step: 10 } as const;
const HEIGHT = { min: 20, max: 120, step: 1 } as const;
const CABLES = { min: 3, max: 12, step: 1 } as const;
const SPREAD = { min: 0, max: 100, step: 5 } as const;
/** So long a pair of cables takes to be hung, s. */
const PAIR_S = 0.9;
/** The arrangements by name, as parts of the pylon the cables are spread over. */
const ARRANGEMENTS = { fan: 0, semi: 0.5, harp: 1 } as const;
type Arrangement = keyof typeof ARRANGEMENTS;
const NAMES = Object.keys(ARRANGEMENTS) as Arrangement[];

/** The preview: a pair every so many seconds, then the finished bridge for a while, the fan and the harp in turn. */
const PREVIEW = { pair_s: 0.6, rest_s: 3 } as const;

/** A typed number is kept by the field even beyond the slider's ends; the bridge takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** The bridge as the reader leaves it: `built` may be between two pairs while it grows. */
const standing = (bridge: Setup): Setup => ({ ...bridge, built: Math.floor(bridge.built) });

type Change = (next: (before: Setup) => Setup) => void;

/**
 * The bridge on slanting cables (`experiments.cablestay`): what each cable carries and how it presses the road, from the browser
 * port (`simulate/cablestay.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CablestayPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.cablestay as CablestayRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const bridge = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="cablestay"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cablestay.at.bridge")}</p>
          <p>{t("experiments.cablestay.at.set")}</p>
        </>
      }
      whatHappens={<CablestayModel />}
      computed={<CablestayComputed />}
      sweetSpot={<CablestayTrick setup={bridge && standing(bridge)} />}
    >
      {defaults.isPending || !start || !bridge ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CablestayPlay bridge={bridge} onChange={(next) => setChosen((before) => next(before ?? start))} />
      )}
    </ExhibitFrame>
  );
}

/** The bridge growing pair by pair, for the overview. */
export function CablestayPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cablestay as CablestayRequest | undefined;
  return start ? <CablestayLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CablestayLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const round = start.cables * PREVIEW.pair_s + PREVIEW.rest_s;
  const built = Math.min(start.cables, 1 + Math.floor((clock % round) / PREVIEW.pair_s));
  const spread = Math.floor(clock / round) % 2 === 0 ? ARRANGEMENTS.fan : ARRANGEMENTS.harp;
  return <BridgeView setup={{ ...start, built, spread }} />;
}

function CablestaySliders({
  setup,
  change,
  onTyping,
}: {
  setup: Setup;
  change: (part: Partial<Setup>) => void;
  onTyping: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cablestay.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("arrangement")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        allowEmpty
        value={NAMES.find((name) => ARRANGEMENTS[name] === setup.spread) ?? null}
        onChange={(v: Arrangement | null) => {
          if (v !== null) change({ spread: ARRANGEMENTS[v] });
        }}
        options={NAMES.map((name) => ({ value: name, label: p(name) }))}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={setup.height_m}
        {...HEIGHT}
        digits={0}
        hint={p("height_hint")}
        onChange={(v) => change({ height_m: clamp(v, HEIGHT) })}
      />
      <SliderField
        label={p("arm")}
        unit="m"
        value={setup.arm_m}
        {...ARM}
        digits={0}
        hint={p("arm_hint")}
        onChange={(v) => change({ arm_m: clamp(v, ARM) })}
      />
      <SliderField
        label={p("spread")}
        unit="%"
        value={100 * setup.spread}
        {...SPREAD}
        digits={0}
        hint={p("spread_hint")}
        onChange={(v) => change({ spread: clamp(v, SPREAD) / 100 })}
      />
      <SliderField
        label={p("cables")}
        unit=""
        value={setup.cables}
        {...CABLES}
        digits={0}
        hint={p("cables_hint")}
        onChange={(v) => change({ cables: Math.round(clamp(v, CABLES)) })}
      />
      {/* The next pair would write over a number being typed. */}
      <div onFocusCapture={onTyping}>
        <SliderField
          label={p("built")}
          unit=""
          value={setup.built}
          min={1}
          max={setup.cables}
          step={1}
          digits={0}
          hint={p("built_hint")}
          onChange={(v) => change({ built: Math.round(clamp(v, { min: 1, max: setup.cables })) })}
        />
      </div>
    </>
  );
}

function CablestayTiles({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cablestay.play.${key}`);
  const shown = figures(setup);
  const last = stays(setup)[setup.built - 1];
  return (
    <Figures
      tiles={[
        { key: "piece", label: p("piece"), value: shown.piece_kn, digits: 0, unit: "kN" },
        { key: "angle", label: p("angle"), value: last.angle_deg, digits: 1, unit: "°" },
        { key: "pull", label: p("pull"), value: last.pull_kn, digits: 0, unit: "kN" },
        { key: "push", label: p("push"), value: last.push_kn, digits: 0, unit: "kN" },
        { key: "deck", label: p("deck"), value: shown.deck_kn, digits: 0, unit: "kN" },
        { key: "steel", label: p("steel"), value: shown.steel_t, digits: 1, unit: "t" },
      ]}
    />
  );
}

/** How much of the bridge stands, and how hard its road is pressed. */
function CablestayStatus({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const values: Record<string, string> = {
    built: formatNumber(setup.built, 0, locale),
    all: formatNumber(setup.cables, 0, locale),
    deck: forceText(shown.deck_kn, locale),
    pylon: forceText(shown.pylon_kn, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.cablestay.play.status.${setup.built < setup.cables ? "building" : "done"}`, values)}
    </p>
  );
}

function CablestayPlay({ bridge, onChange }: { bridge: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cablestay.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const setup = standing(bridge);
  const full = setup.built >= setup.cables;

  useFrameLoop(running && !full, (dt) =>
    onChange((before) => ({ ...before, built: Math.min(before.cables, before.built + dt / PAIR_S) })),
  );

  const change = (part: Partial<Setup>) => {
    // Or the next frame would write over it.
    if (part.built !== undefined) setRunning(false);
    onChange((before) => {
      const next = { ...before, ...part };
      // A finished bridge stays finished with more cables, and none has more pairs than cables.
      const finished = before.built >= before.cables && part.built === undefined;
      return { ...next, built: finished ? next.cables : Math.min(next.cables, next.built) };
    });
  };

  // A check case's "Set it up": the whole bridge.
  useCheckSetting("cablestay", (setting) => {
    change({
      arm_m: settingNumber(setting, "arm_m", setup.arm_m),
      height_m: settingNumber(setting, "height_m", setup.height_m),
      cables: settingNumber(setting, "cables", setup.cables),
      built: settingNumber(setting, "built", setup.built),
      spread: settingNumber(setting, "spread", setup.spread),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <RunPauseButton
          running={running && !full}
          started={!full && setup.built > 1}
          onRunningChange={(on) => {
            // A finished bridge is built anew.
            if (on && full) onChange((before) => ({ ...before, built: 1 }));
            setRunning(on);
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BridgeView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CablestayStatus setup={setup} />
          <CablestaySliders setup={setup} change={change} onTyping={() => setRunning(false)} />
          <CablestayTiles setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}
