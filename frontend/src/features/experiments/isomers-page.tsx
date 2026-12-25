import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { IsomersRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/isomers";
import { ExhibitFrame } from "./exhibit-frame";
import { begun, foundOf, join, missingOf, resized, revealed, takeOff, wiped, type Desk } from "./isomers-paper";
import { IsomersComputed, IsomersModel, IsomersTrick } from "./isomers-sections";
import { AlbumView, BoardView, formulaOf } from "./isomers-views";
import { IconAction, RestartButton } from "./play-controls";
import type { PreviewProps } from "./preview-mode";
import {
  boilsC,
  estimateC,
  isIsomer,
  isomersOf,
  known,
  laid,
  LEAST_CARBONS,
  MOST_CARBONS,
  pathNumber,
  threeApart,
  type Isomer,
} from "./simulate/isomers";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The numbers of carbon atoms the reader can choose. */
const SIZES = Array.from({ length: MOST_CARBONS - LEAST_CARBONS + 1 }, (_, k) => LEAST_CARBONS + k);
/** The preview: the five of six carbon atoms, each built atom by atom, then held; seconds. */
const PREVIEW = { carbons: 6, atom_s: 0.4, each_s: 4.4 } as const;

/** What the page begins with: a chain with one atom missing. */
function startOf(defaults: IsomersRequest): Desk | null {
  return isIsomer(defaults.isomer) ? begun(defaults.carbons, defaults.isomer) : null;
}

/**
 * Same formula, another shape (`experiments.isomers`): the reader joins carbon atoms on
 * squared paper, and the page says which molecule it is and whether it was there before, till
 * all of a formula are found. From the browser port (`simulate/isomers.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function IsomersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data ? startOf(defaults.data.isomers) : null;
  return (
    <ExhibitFrame
      exhibit="isomers"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.isomers.at.arms")}</p>
          <p>{t("experiments.isomers.at.play")}</p>
          <p>{t("experiments.isomers.at.ask")}</p>
        </>
      }
      whatHappens={<IsomersModel />}
      computed={<IsomersComputed />}
      sweetSpot={<IsomersTrick />}
    >
      {!start ? <BuildPending pending={defaults.isPending} error={defaults.error} /> : <IsomersPlay start={start} />}
    </ExhibitFrame>
  );
}

/** The five molecules of six carbon atoms, built one after the other, for the overview. */
export function IsomersPreview({ paused }: PreviewProps) {
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((now) => now + dt));
  const all = isomersOf(PREVIEW.carbons);
  const { skeleton, places } = laid(all[Math.floor(clock / PREVIEW.each_s) % all.length]);
  const atoms = Math.min(PREVIEW.carbons, 1 + Math.floor((clock % PREVIEW.each_s) / PREVIEW.atom_s));
  // Held still from the start, the first molecule stands whole: a lone methane says nothing.
  const shown = clock === 0 ? PREVIEW.carbons : atoms;
  return <BoardView board={{ skeleton: skeleton.slice(0, shown), places: places.slice(0, shown) }} />;
}

/** What the drawing is, and how many of its formula are found. */
function Status({ desk }: { desk: Desk }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string | number>) => t(`experiments.isomers.play.status.${key}`, o);
  const { board, carbons, last } = desk;
  const found = foundOf(desk).length;
  const all = missingOf(desk).length === 0;
  return (
    <div className="space-y-1" role="status">
      <p className="text-sm font-medium text-primary">
        {last
          ? p(last.how, { name: t(`experiments.isomers.name.${last.isomer}`) })
          : p("building", { atoms: board.skeleton.length, carbons })}
      </p>
      <p className="text-sm text-secondary">
        {p(all ? "all" : found ? "more" : "none", { found, formula: formulaOf(carbons) })}
      </p>
    </div>
  );
}

function IsomerFigures({ isomer, skeleton }: { isomer: Isomer; skeleton: readonly number[] }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.isomers.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "boils", label: p("boils_tile"), value: boilsC(isomer), digits: 1, unit: "°C" },
        { key: "estimate", label: p("estimate_tile"), value: estimateC(skeleton), digits: 1, unit: "°C" },
        { key: "paths", label: p("paths_tile"), value: pathNumber(skeleton), digits: 0 },
        { key: "pairs", label: p("pairs_tile"), value: threeApart(skeleton), digits: 0 },
      ]}
    />
  );
}

function IsomersPlay({ start }: { start: Desk }) {
  const { t } = useTranslation();
  const [desk, setDesk] = useState(start);
  const { board, carbons, last } = desk;
  const p = (key: string) => t(`experiments.isomers.play.${key}`);

  // A check case's "Set it up": its number of atoms and its molecule on the paper.
  useCheckSetting("isomers", (setting) => {
    if (isIsomer(setting.isomer)) setDesk(begun(settingNumber(setting, "carbons", carbons), setting.isomer));
    return true;
  });

  const missing = board.skeleton.length < carbons;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RestartButton onClick={() => setDesk(start)} />
          <IconAction icon={Eraser} label={p("wipe")} onClick={() => setDesk(wiped)} />
          <Button size="sm" disabled={missingOf(desk).length === 0} onClick={() => setDesk(revealed)}>
            {p("reveal")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("formula")}
            size="sm"
            overflow="wrap"
            value={String(carbons)}
            onChange={(size: string) => setDesk((now) => resized(now, Number(size)))}
            options={SIZES.map((size) => ({ value: String(size), label: formulaOf(size) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <BoardView
              board={board}
              onJoin={missing ? (atom, side) => setDesk((now) => join(now, atom, side)) : undefined}
              onTakeOff={(end) => setDesk((now) => takeOff(now, end))}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <Status desk={desk} />
          <figure className="space-y-2">
            <AlbumView carbons={carbons} found={foundOf(desk)} current={last?.isomer ?? null} />
            <figcaption className="text-center text-caption text-muted">{p("album_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <IsomerFigures isomer={known(board.skeleton)} skeleton={board.skeleton} />
        </div>
      </div>
    </WidgetCard>
  );
}
