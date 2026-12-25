import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThedressRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/thedress";
import { ExhibitFrame } from "./exhibit-frame";
import { figures, KELVIN, LEVEL, type DressFigures, type Lamp } from "./simulate/thedress";
import { SIDE } from "./stage";
import { ThedressComputed, ThedressModel, ThedressTrick } from "./thedress-sections";
import { DressView, LampChart, PairView } from "./thedress-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The two lamps people are thought to assume: blue shade, dimmer than the screen's white, and a lamp far brighter. */
const COOL: Lamp = { kelvin: 12_000, level: 0.55 };
const WARM: Lamp = { kelvin: 3500, level: 4 };
const PAIR = [COOL, WARM] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * White and gold, or blue and black? (`experiments.thedress`): the pixels of the dress read under the lamp the visitor sets,
 * from the browser port (`simulate/thedress.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function ThedressPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.thedress as ThedressRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="thedress"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.thedress.at.photo")}</p>
          <p>{t("experiments.thedress.at.you")}</p>
        </>
      }
      whatHappens={<ThedressModel />}
      computed={<ThedressComputed />}
      sweetSpot={<ThedressTrick lamps={PAIR} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ThedressPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The same pixels under a cool and a warm lamp, for the overview; nothing moves. */
export function ThedressPreview() {
  return <PairView lamps={PAIR} />;
}

function Status({ now }: { now: DressFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const name = (key: string) => t(`experiments.thedress.names.${key}`);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {now.possible
        ? t("experiments.thedress.play.status.possible", { cloth: name(now.cloth.name), lace: name(now.lace.name) })
        : t("experiments.thedress.play.status.impossible", {
            // Rounded up, so that the number named is one that does.
            least: formatNumber(Math.ceil(now.least_level * 100) / 100, 2, locale),
          })}
    </p>
  );
}

/** Three lamps to choose from: cool shade, white light and a bright warm lamp. */
function Choices({ start, onChange }: { start: Lamp; onChange: (next: Lamp) => void }) {
  const { t } = useTranslation();
  const lamps: [string, Lamp][] = [
    ["cool", COOL],
    ["white", start],
    ["warm", WARM],
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {lamps.map(([key, lamp]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(lamp)}>
          {t(`experiments.thedress.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function Sliders({ lamp, onChange }: { lamp: Lamp; onChange: (next: Lamp) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thedress.play.${key}`);
  return (
    <>
      <SliderField
        label={p("kelvin")}
        unit="K"
        value={lamp.kelvin}
        min={KELVIN[0]}
        max={KELVIN[1]}
        step={100}
        digits={0}
        log
        marks={[WARM.kelvin, 6500, COOL.kelvin]}
        hint={p("kelvin_hint")}
        onChange={(v) => onChange({ ...lamp, kelvin: clamp(v, KELVIN) })}
      />
      <SliderField
        label={p("level")}
        unit=""
        value={lamp.level}
        min={LEVEL[0]}
        max={LEVEL[1]}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("level_hint")}
        onChange={(v) => onChange({ ...lamp, level: clamp(v, LEVEL) })}
      />
    </>
  );
}

function Tiles({ now }: { now: DressFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thedress.play.${key}`);
  const name = (key: string) => t(`experiments.thedress.names.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "cloth_light",
          label: p("cloth_light"),
          value: now.cloth.lightness,
          digits: 0,
          note: name(now.cloth.name),
        },
        { key: "lace_light", label: p("lace_light"), value: now.lace.lightness, digits: 0, note: name(now.lace.name) },
        { key: "cloth_chroma", label: p("cloth_chroma"), value: now.cloth.chroma, digits: 0 },
        { key: "lace_chroma", label: p("lace_chroma"), value: now.lace.chroma, digits: 0 },
        { key: "least", label: p("least"), value: now.least_level, digits: 2, note: p("least_note") },
      ]}
    />
  );
}

function ThedressPlay({ start }: { start: Lamp }) {
  const { t } = useTranslation();
  const [lamp, setLamp] = useState<Lamp>(start);
  const now = figures(lamp);

  // A check case's "Set it up": its lamp.
  useCheckSetting("thedress", (setting) => {
    setLamp({
      kelvin: clamp(settingNumber(setting, "kelvin", lamp.kelvin), KELVIN),
      level: clamp(settingNumber(setting, "level", lamp.level), LEVEL),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.thedress.${key}`);
  return (
    <WidgetCard title={p("play.title")} hint={p("play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices start={start} onChange={setLamp} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <DressView now={now} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LampChart now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status now={now} />
          <Sliders lamp={lamp} onChange={setLamp} />
          <Tiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
