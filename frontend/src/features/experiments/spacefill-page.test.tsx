/**
 * Solids that fill space, the page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the pieces,
 * their angles and the walls drawn, every equation explained; pieces taken away and put in; each kind of solid; the block; the view
 * going round; a check case's "Set it up"; and the preview.
 *
 * The frames are the test's own, so a round takes no time.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpacefillPage, SpacefillPreview } from "./spacefill-page";

const S = E.spacefill;
const P = S.play;
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line));
/** The page's own line: the kit's tiles have `status` regions of their own, empty ones. */
const says = (text: string) =>
  expect(screen.getAllByRole("status").map((element) => plain(element.textContent ?? ""))).toContain(text);
const ring = () => screen.findByRole("img", { name: S.view_ring });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const drawn = () => screen.getAllByTestId("piece").map((piece) => piece.innerHTML);

let frames: FrameRequestCallback[] = [];
let clock = 0;
/** Lets the view go round for so many frames of a tenth of a second. */
function run(count: number) {
  clock = Math.max(clock, performance.now());
  for (let i = 0; i < count && frames.length > 0; i++) {
    const due = frames;
    frames = [];
    clock += 100;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

beforeEach(() => {
  mockExperiments();
  frames = [];
  clock = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("solids that fill space", () => {
  it("draws five tetrahedra, their angles and the walls, every equation explained", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    expect(screen.getAllByTestId("piece")).toHaveLength(5);
    expect(screen.getAllByTestId("slice")).toHaveLength(5);
    expect(screen.getByTestId("left").textContent).toBe("7.36°");
    expect(screen.getAllByTestId("wall")).toHaveLength(6);
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    says(fill(P.status.crack, { n: "5", left: "7.36", next: "70.53" }));
  });

  it("takes pieces away and says how much room there is", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    setSlider(P.count, "3");
    expect(screen.getAllByTestId("piece")).toHaveLength(3);
    says(fill(P.status.room, { n: "3", left: "148.41", next: "70.53" }));
  });

  it("closes the ring with cubes and leaves a crack with dodecahedra", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    expect(screen.getByRole("button", { name: P.to_block })).toBeDisabled();
    choose(P.kits.cube);
    says(fill(P.status.closed, { n: "4" }));
    expect(screen.queryByTestId("open")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: P.to_block })).toBeEnabled();
    choose(P.kits.dodecahedron);
    says(fill(P.status.crack, { n: "3", left: "10.30", next: "116.57" }));
  });

  it("builds a neighbour onto every face, and goes back to the ring", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    choose(P.kits.truncated);
    press(P.to_block);
    expect(screen.getByRole("img", { name: S.view_block })).toBeInTheDocument();
    expect(screen.getAllByTestId("piece")).toHaveLength(15);
    says(plain(`${P.status.block} ${P.status.pulled}`));
    choose(P.kits.mixed);
    expect(screen.getAllByTestId("piece")).toHaveLength(9);
    says(plain(`${P.status.block_mixed} ${P.status.pulled}`));
    press(P.to_ring);
    says(fill(P.status.closed, { n: "4" }));
    press(P.to_block);
    choose(P.kits.tetrahedron);
    says(fill(P.status.crack, { n: "5", left: "7.36", next: "70.53" }));
  });

  it("pulls the pieces apart without changing an angle", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    const before = drawn();
    setSlider(P.pull, "0.3");
    expect(drawn()).not.toEqual(before);
    expect(screen.getByTestId("left").textContent).toBe("7.36°");
    says(`${fill(P.status.crack, { n: "5", left: "7.36", next: "70.53" })} ${plain(P.status.pulled)}`);
  });

  it("waits, goes round, and stops where the reader sets the view", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    const before = drawn();
    run(5);
    expect(drawn()).toEqual(before);
    press(P.start);
    run(10);
    await waitFor(() => expect(drawn()).not.toEqual(before));
    setSlider(P.yaw, "200");
    const set = drawn();
    run(10);
    expect(drawn()).toEqual(set);
  });

  it("stands still as soon as a reader enters the angle's field", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    press(P.start);
    run(10);
    act(() => screen.getByRole("slider", { name: P.yaw }).focus());
    const held = drawn();
    run(10);
    expect(drawn()).toEqual(held);
  });

  it("sets up a case", async () => {
    renderWithProviders(<SpacefillPage />);
    await ring();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[1]));
    await waitFor(() => says(fill(P.status.crack, { n: "3", left: "10.30", next: "116.57" })));
    act(() => fireEvent.click(buttons[5]));
    await waitFor(() => says(plain(P.status.block)));
  });

  it("previews a block, no controls", async () => {
    renderWithProviders(<SpacefillPreview paused />);
    expect(await screen.findByRole("img", { name: S.view_block })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
