import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SevendigitsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sevendigits";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { SevendigitsRun } from "./sevendigits-run";
import { SevendigitsComputed, SevendigitsModel, SevendigitsTrick } from "./sevendigits-sections";
import { CountView } from "./sevendigits-views";
import {
  KINDS,
  MOST_GROUP,
  MOST_ITEMS,
  MOST_SLOTS,
  TEST_GROUP,
  figures,
  type Kind,
  type Setup,
} from "./simulate/sevendigits";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: an item every so many seconds, the whole list singly until `grouped_s`, then in groups. */
const PREVIEW = { item_s: 0.5, grouped_s: 7.5, loop_s: 11.5 } as const;

const whole = (v: number, most: number) => Math.round(Math.min(most, Math.max(1, v)));

/**
 * How much fits into the head (`experiments.sevendigits`): the visitor repeats digits, singly or in
 * groups, until right and wrong take turns, and a count of pieces and places says why a telephone
 * number is written in groups, from the browser port (`simulate/sevendigits.ts`, held to the engine by
 * `simulate.test.ts`). No route: the count's start comes with the defaults; the visitor's answers stay
 * on the page.
 */
export function SevendigitsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sevendigits as SevendigitsRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="sevendigits"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sevendigits.at.card")}</p>
          <p>{t("experiments.sevendigits.at.groups")}</p>
          <p>{t("experiments.sevendigits.at.private")}</p>
        </>
      }
      whatHappens={<SevendigitsModel />}
      computed={<SevendigitsComputed />}
      sweetSpot={<SevendigitsTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SevendigitsRun />
          <CountCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Ten digits coming one by one, three of them without a place, then in groups, for the overview. */
export function SevendigitsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sevendigits as SevendigitsRequest | undefined;
  return start ? <PreviewCount setup={start} paused={paused} /> : <PreviewPending />;
}

function PreviewCount({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const at = clock % PREVIEW.loop_s;
  if (at >= PREVIEW.grouped_s) return <CountView setup={{ ...setup, group: TEST_GROUP }} />;
  return <CountView setup={setup} shown={Math.min(setup.items, Math.floor(at / PREVIEW.item_s) + 1)} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const { kind } = setting;
  return {
    kind: kind === "binary" || kind === "digits" || kind === "letters" ? kind : current.kind,
    items: Math.round(settingNumber(setting, "items", current.items)),
    group: Math.round(settingNumber(setting, "group", current.group)),
    slots: Math.round(settingNumber(setting, "slots", current.slots)),
  };
}

/** The list, its groups and the places, whether they are enough, and the count's figures. */
function CountControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.sevendigits.play.${key}`, values);
  const shown = figures(setup);
  const values = { pieces: String(shown.pieces), slots: String(setup.slots), over: String(shown.over) };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(shown.fits ? "status.fits" : "status.over", values)}
      </p>
      <SliderField
        label={p("items")}
        unit=""
        value={setup.items}
        min={1}
        max={MOST_ITEMS}
        step={1}
        digits={0}
        marks={[10]}
        onChange={(v) => onSetup({ ...setup, items: whole(v, MOST_ITEMS) })}
      />
      <SliderField
        label={p("group")}
        unit=""
        value={setup.group}
        min={1}
        max={MOST_GROUP}
        step={1}
        digits={0}
        marks={[3]}
        hint={p("group_hint")}
        onChange={(v) => onSetup({ ...setup, group: whole(v, MOST_GROUP) })}
      />
      <SliderField
        label={p("slots")}
        unit=""
        value={setup.slots}
        min={1}
        max={MOST_SLOTS}
        step={1}
        digits={0}
        marks={[4, 7]}
        hint={p("slots_hint")}
        onChange={(v) => onSetup({ ...setup, slots: whole(v, MOST_SLOTS) })}
      />
      <Figures
        tiles={[
          { key: "pieces", label: p("pieces_tile"), value: shown.pieces, digits: 0 },
          { key: "most", label: p("most_tile"), value: shown.most_items, digits: 0, note: p("most_note") },
          {
            key: "bits",
            label: p("bits_tile"),
            value: shown.bits,
            digits: 1,
            unit: "bit",
            note: p("bits_note", { bits: formatNumber(shown.piece_bits, 1, locale) }),
          },
          { key: "names", label: p("names_tile"), value: shown.names, digits: 0, note: p("names_note") },
        ]}
      />
    </>
  );
}

/** The count: the pieces of a list in the places there are. */
function CountCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sevendigits.play.${key}`);

  // A check case's "Set it up": its list, its groups and its places.
  useCheckSetting("sevendigits", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={setup.kind}
            onChange={(kind: Kind) => onSetup({ ...setup, kind })}
            options={(Object.keys(KINDS) as Kind[]).map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <CountView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CountControls setup={setup} onSetup={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
