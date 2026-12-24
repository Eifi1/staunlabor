/**
 * The missing window's page against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings and every equation explained; the pictures taking turns
 * with the blink between them; a window missed and then found with the arrow keys; giving up and
 * Stop; the model with the blink and without; the sliders; the check cases' "Set it up"; the preview.
 *
 * The visitor answers by the keyboard here: jsdom lays nothing out, so a click has no place in the
 * drawing. The turns run on real frames, two thirds of a second each.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ChangeblindPage, ChangeblindPreview } from "./changeblind-page";
import { shownAt } from "./changeblind-run";
import { COLUMNS, STOREYS, sitting, street } from "./simulate/changeblind";

const C = E.changeblind;
const PAGE = { things: 48, held: 5, shown_ms: 560 };
/** The page opens on street 1997; the first start draws the next. */
const FIRST = 1998;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The two cards' own lines: the search's first, then the model's. */
const statuses = () => [...document.querySelectorAll("p[role=status]")].map((line) => line.textContent ?? "");
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const idle = () => screen.findByRole("img", { name: C.view_street });
const searching = () => screen.getByRole("application", { name: C.view_street });

const modelSays = (mean: number, seconds: number, latest: number) =>
  fill(C.play.status, { mean: mean.toFixed(1), seconds: seconds.toFixed(1), latest: String(latest) });
const start = modelSays(5.3, 3.4, 10);

/** Points at `place` with the arrow keys, from the corner the first press marks, and answers with Enter. */
function answer(place: number) {
  const inHouse = place % (COLUMNS * STOREYS);
  const across = Math.floor(place / (COLUMNS * STOREYS)) * COLUMNS + (inHouse % COLUMNS);
  const key = (name: string) => act(() => fireEvent.keyDown(searching(), { key: name }));
  // Back to the corner first, wherever an earlier answer left the mark.
  for (let i = 0; i < 12; i++) key("ArrowLeft");
  for (let i = 0; i < 5; i++) key("ArrowUp");
  for (let i = 0; i < across; i++) key("ArrowRight");
  for (let i = 0; i < Math.floor(inHouse / COLUMNS); i++) key("ArrowDown");
  key("Enter");
}

beforeEach(() => {
  mockExperiments();
});

describe("the missing window", () => {
  it("draws the street at rest, the chart and what was measured, every equation explained", async () => {
    renderWithProviders(<ChangeblindPage />);
    await idle();
    expect(screen.getByTestId("with")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_chance })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_measured })).toBeInTheDocument();
    // Three in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    expect(statuses()).toEqual([C.run.status.idle, start]);
    expect(screen.queryByRole("button", { name: C.run.stop })).not.toBeInTheDocument();
  });

  it("shows a picture for 560 ms, blinks for 80 ms, then shows the other", () => {
    expect(shownAt(0, PAGE, true)).toEqual({ blank: false, changed: false });
    expect(shownAt(559, PAGE, true)).toEqual({ blank: false, changed: false });
    expect(shownAt(560, PAGE, true)).toEqual({ blank: true, changed: false });
    expect(shownAt(640, PAGE, true)).toEqual({ blank: false, changed: true });
    expect(shownAt(1280, PAGE, true)).toEqual({ blank: false, changed: false });
    expect(shownAt(600, PAGE, false)).toEqual({ blank: false, changed: false });
  });

  it("tells a wrong place, then the find, and keeps its time", { timeout: 180_000 }, async () => {
    renderWithProviders(<ChangeblindPage />);
    await idle();
    press(C.run.start);
    expect(statuses()[0]).toBe(C.run.status.running);
    await waitFor(() => expect(screen.getByTestId("without")).toBeInTheDocument(), { timeout: 60_000 });
    const town = street(PAGE, FIRST);
    const gone = town.places[town.missing];
    answer(gone === 0 ? 1 : 0);
    expect(statuses()[0]).toBe(C.run.status.missed);
    answer(gone);
    expect(statuses()[0].startsWith(C.run.status.found.split("{{")[0])).toBe(true);
    expect(screen.getByText(fill(C.run.finds, { n: "1" }))).toBeInTheDocument();
    expect(screen.getAllByTestId("mine")).toHaveLength(1);
    // The pictures go on with the window ringed, until they are stopped.
    press(C.run.stop);
    expect(screen.queryByRole("button", { name: C.run.stop })).not.toBeInTheDocument();
    // With other windows the find cannot be compared any more.
    setSlider(C.play.things, "24");
    await waitFor(() => expect(screen.queryByTestId("mine")).not.toBeInTheDocument());
  });

  it("gives the window away when asked, and stops at once", async () => {
    renderWithProviders(<ChangeblindPage />);
    await idle();
    press(C.run.start);
    press(C.run.show);
    expect(statuses()[0]).toBe(C.run.status.shown);
    press(C.run.start);
    press(C.run.stop);
    expect(statuses()[0]).toBe(C.run.status.idle);
    expect(screen.queryByTestId("mine")).not.toBeInTheDocument();
  });

  it("lets the model search: group by group with the blink, at once without", { timeout: 180_000 }, async () => {
    renderWithProviders(<ChangeblindPage />);
    await idle();
    press(C.run.model);
    expect(statuses()[0]).toBe(C.run.status.model_on);
    const groups = sitting(PAGE, FIRST);
    const seconds = (groups.length * 0.64).toFixed(1);
    const found = fill(C.run.status.model_found, { seconds, looked: String(groups.flat().length) });
    await waitFor(() => expect(statuses()[0]).toBe(found), { timeout: 60_000 });
    pick(C.run.no_blink);
    expect(statuses()[0]).toBe(C.run.status.idle);
    press(C.run.model);
    expect(statuses()[0]).toBe(C.run.status.model_flash);
    const flashed = fill(C.run.status.model_flashed, { seconds: "0.6" });
    await waitFor(() => expect(statuses()[0]).toBe(flashed), { timeout: 60_000 });
    // The model's finds are not the visitor's.
    expect(screen.queryByTestId("mine")).not.toBeInTheDocument();
  });

  it("follows the sliders and sets up the check cases", async () => {
    renderWithProviders(<ChangeblindPage />);
    await idle();
    setSlider(C.play.held, "4");
    await waitFor(() => expect(statuses()[1]).toBe(modelSays(6.5, 4.16, 12)));
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    await waitFor(() => expect(statuses()[1]).toBe(modelSays(2.9, 1.9, 5)));
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(statuses()[1]).toBe(start));
  });

  it("previews the street with the window ringed, no controls", async () => {
    renderWithProviders(<ChangeblindPreview paused />);
    expect(await idle()).toBeInTheDocument();
    expect(screen.getByTestId("without")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
