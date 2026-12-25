import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useTones } from "@/shared/lib/use-tones";
import type { DecibelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DecibelComputed, DecibelModel, DecibelTrick } from "./decibel-sections";
import { GainChart, ViolinsView } from "./decibel-views";
import { CHECKS } from "./checks/decibel";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COMPARED_M,
  DISTANCE_M,
  figures,
  PLAYERS,
  type DecibelFigures,
  type Players,
  type Rule,
} from "./simulate/decibel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const RULE_ORDER: readonly Rule[] = ["warren", "stevens", "poulton"];
/** The tone one can listen to: an A with two weaker overtones, and how loud each is of the first. */
const TONE_HZ = [440, 880, 1320] as const;
const TONE_SHARE = [1, 0.5, 0.3] as const;
/** The tone is at its full (and still quiet) level this far above one violin at ten metres, and no louder nearer by. */
const FULL_DB = 20;
/** The preview: so many violins, one after the other, each for a second. */
const PREVIEW_PLAYERS = [1, 2, 3, 5, 10, 20, 50, 100] as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, Math.round(v)));

/**
 * Ten violins, twice as loud (`experiments.decibel`): the reader adds violins and walks off, and
 * two scales follow, the decibels and how many times as loud that is. From the browser port
 * (`simulate/decibel.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults. Nothing sounds until the reader asks.
 */
export function DecibelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.decibel as DecibelRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="decibel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.decibel.at.violins")}</p>
          <p>{t("experiments.decibel.at.walk")}</p>
        </>
      }
      whatHappens={<DecibelModel />}
      computed={<DecibelComputed />}
      sweetSpot={<DecibelTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DecibelPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One violin after another joins in, for the overview. */
export function DecibelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.decibel as DecibelRequest | undefined;
  return start ? <DecibelPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The preview's setting `seconds` into its loop. */
function previewed(start: Players, seconds: number): Players {
  return { ...start, players: PREVIEW_PLAYERS[Math.floor(seconds) % PREVIEW_PLAYERS.length] };
}

/** What the reader is told: how loud it is now against one violin at ten metres, and what one more would do. */
function useStatus(setting: Players, shown: DecibelFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.decibel.play.status.${key}`, o);
  const values = {
    n: formatNumber(setting.players, 0, locale),
    m: formatNumber(setting.distance_m, 0, locale),
    times: formatNumber(shown.loudness, 2, locale),
  };
  const compared = setting.players === 1 && setting.distance_m === COMPARED_M;
  const now = compared ? s("compared", values) : s(setting.players === 1 ? "one" : "many", values);
  const next = s(shown.step_heard ? "next_heard" : "next_unheard", { step: formatNumber(shown.step_db, 2, locale) });
  return `${now} ${next}`;
}

/** How many violins, how far off, and whose rule for "twice as loud". */
function DecibelSliders({ setting, onSetting }: { setting: Players; onSetting: (next: Players) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.decibel.play.${key}`);
  return (
    <>
      <SliderField
        label={p("players")}
        unit=""
        value={setting.players}
        min={PLAYERS[0]}
        max={PLAYERS[1]}
        step={1}
        digits={0}
        hint={p("players_hint")}
        onChange={(v) => onSetting({ ...setting, players: clamp(v, PLAYERS) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={setting.distance_m}
        min={DISTANCE_M[0]}
        max={DISTANCE_M[1]}
        step={1}
        digits={0}
        marks={[COMPARED_M]}
        hint={p("distance_hint")}
        onChange={(v) => onSetting({ ...setting, distance_m: clamp(v, DISTANCE_M) })}
      />
    </>
  );
}

/** The level, what it has over one violin here, the loudness, and what the chosen rule asks for. */
function DecibelTiles({ shown }: { shown: DecibelFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.decibel.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "level", label: p("level_tile"), value: shown.level_db, digits: 1, unit: "dB" },
        { key: "gain", label: p("gain_tile"), value: shown.gain_db, digits: 1, unit: "dB" },
        { key: "loud", label: p("loud_tile"), value: shown.loudness, digits: 2, note: p("loud_note") },
        { key: "double", label: p("double_tile"), value: shown.double_players, digits: 1, note: p("double_note") },
        { key: "half", label: p("half_tile"), value: shown.half_distance, digits: 1, note: p("half_note") },
      ]}
    />
  );
}

/** The buttons under the drawing: one more, twice and ten times as many, and back to one. */
function DecibelActions({ setting, onSetting }: { setting: Players; onSetting: (next: Players) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.decibel.play.${key}`);
  const to = (players: number) => onSetting({ ...setting, players });
  // Off where it would pass the last violin: ×10 on 20 would bring a hundred, only five times as many.
  const button = (words: string, name: string, players: number) => (
    <Button
      variant="secondary"
      size="sm"
      aria-label={name}
      title={name}
      disabled={players > PLAYERS[1]}
      onClick={() => to(players)}
    >
      {words}
    </Button>
  );
  return (
    <>
      {button("+1", p("add_one"), setting.players + 1)}
      {button("×2", p("add_double"), 2 * setting.players)}
      {button("×10", p("add_ten"), 10 * setting.players)}
      <RestartButton
        labels={{ restart: p("again") }}
        onClick={() => onSetting({ ...setting, players: 1, distance_m: COMPARED_M })}
      />
    </>
  );
}

function DecibelPlay({ start, preview = false, paused = false }: { start: Players } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [chosen, setSetting] = useState<Players>(start);
  const [seconds, setSeconds] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const setting = preview ? previewed(start, seconds) : chosen;
  const shown = figures(setting);
  const status = useStatus(setting, shown);

  useFrameLoop(preview && running, (dt) => setSeconds((s) => s + dt));

  const amplitude = Math.min(1, 10 ** ((shown.more_db - FULL_DB) / 20));
  const tones = useTones(
    soundOn && !preview,
    TONE_HZ,
    TONE_SHARE.map((share) => share * amplitude),
    1,
  );

  // A check case's "Set it up": its violins, its distance, its rule.
  useCheckSetting("decibel", (asked) => {
    if (preview) return false;
    setSetting({
      players: clamp(settingNumber(asked, "players", chosen.players), PLAYERS),
      distance_m: clamp(settingNumber(asked, "distance_m", chosen.distance_m), DISTANCE_M),
      rule: RULE_ORDER.find((rule) => rule === asked.rule) ?? chosen.rule,
    });
    return true;
  });

  const scene = <ViolinsView setting={setting} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.decibel.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<DecibelActions setting={setting} onSetting={setSetting} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("rule")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setting.rule}
            onChange={(rule: Rule) => setSetting({ ...setting, rule })}
            options={RULE_ORDER.map((value) => ({ value, label: p(`rules.${value}`) }))}
          />
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={tones.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <GainChart players={setting.players} doublingDb={shown.doubling_db} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.decibel.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DecibelSliders setting={setting} onSetting={setSetting} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DecibelTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
