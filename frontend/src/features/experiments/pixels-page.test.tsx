/**
 * A picture made of waves, against a mocked engine whose defaults are the real engine's
 * (`src/test/experiments.ts`), the waves themselves the port's (held to the engine by
 * `simulate.test.ts`): the drawings and every equation explained; the quality; the waves
 * by slider and by Run; the pictures and the single blocks; the curtain and the block
 * picked by key; the check cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PixelsPage, PixelsPreview } from "./pixels-page";

const X = E.pixels;
const P = X.play;
const S = P.status;
const fill = (line: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)), line);
const status = () =>
  screen
    .getAllByRole("status")
    .map((s) => s.textContent ?? "")
    .filter(Boolean)[0];
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const opened = () => screen.findByRole("group", { name: X.view_picture });
const drawing = () => screen.getByRole("group", { name: X.view_picture });
const hrefs = () => [...drawing().querySelectorAll("image")].map((image) => image.getAttribute("href"));
/** A figure's tile, value and note, by its label. */
const figure = (name: string) => {
  const label = screen.getAllByText(name).find((found) => !found.closest("figcaption, [role=status]"))!;
  let tile = label;
  while (tile.textContent === name) tile = tile.parentElement!;
  return tile.textContent;
};
const type = (label: string, value: string) => {
  const field = screen.getByRole("textbox", { name: new RegExp(`^${label}`) });
  act(() => fireEvent.change(field, { target: { value } }));
  act(() => fireEvent.blur(field));
};
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

beforeEach(() => mockExperiments());
afterEach(() => vi.restoreAllMocks());

describe("a picture made of waves", () => {
  it("opens with the lake at quality 50, every equation explained", async () => {
    renderWithProviders(<PixelsPage />);
    await opened();
    expect(status()).toBe(fill(S.rounded, { share: 15.6, size: 10.6 }));
    expect(figure(P.error)).toContain("4.31");
    expect(screen.getByRole("button", { name: "Start again" })).toBeDisabled();
    for (const name of [X.view_waves, X.view_edge]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
  });

  it("rounds more coarsely, and shows it on the right half only", async () => {
    renderWithProviders(<PixelsPage />);
    await opened();
    const [before, after] = hrefs();
    expect(before).toMatch(/^data:image\/bmp;base64,Qk/);
    expect(after).not.toBe(before);
    type(P.quality, "10");
    expect(status()).toBe(fill(S.rounded, { share: 4.8, size: 3.4 }));
    expect(hrefs()[0]).toBe(before);
    expect(hrefs()[1]).not.toBe(after);
  });

  it("adds wave by wave until the picture is back", async () => {
    renderWithProviders(<PixelsPage />);
    await opened();
    choose(P.ways.waves);
    expect(status()).toBe(fill(S.waves, { waves: 6, share: 9.4 }));
    expect(screen.getByText(P.size_none)).toBeInTheDocument();
    expect(screen.getByText(fill(P.caption_waves, { left: 6 }))).toBeInTheDocument();
    type(P.waves, "1");
    expect(status()).toBe(S.mean);
    type(P.waves, "64");
    expect(status()).toBe(S.all);
    const [before, after] = hrefs();
    expect(after).toBe(before);
  });

  it("runs from the first wave on", async () => {
    let frame: FrameRequestCallback | undefined;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((next) => {
      frame = next;
      return 1;
    });
    renderWithProviders(<PixelsPage />);
    await opened();
    press(P.run);
    expect(status()).toBe(S.mean);
    const tick = (ms: number) => act(() => frame?.(ms));
    for (let ms = 1000; ms < 2500; ms += 50) tick(ms);
    const waves = Number(/\d+/.exec(status())![0]);
    expect(waves).toBeGreaterThan(2);
    expect(waves).toBeLessThan(8);
    // A setting of the reader's own stops it.
    choose(P.pictures.face);
    expect(screen.getByRole("button", { name: P.run })).toBeInTheDocument();
  });

  it("takes other pictures and single blocks", async () => {
    renderWithProviders(<PixelsPage />);
    await opened();
    choose(P.pictures.letters);
    expect(status()).toBe(fill(S.rounded, { share: 25.9, size: "21.0" }));
    choose(P.pictures.one);
    expect(figure(P.error)).toContain("4.88");
    expect(screen.getByText(P.caption_block)).toBeInTheDocument();
    // Nothing to pick where there is one block only.
    expect(within(drawing()).queryByRole("button")).toBeNull();
    choose(P.blocks.wallace);
    expect(figure(P.bits)).toContain("34");
    choose(P.blocks.ramp);
    expect(screen.getByText(fill(P.caption_waves, { left: 2 }))).toBeInTheDocument();
  });

  it("moves the curtain and the framed block by keys", async () => {
    renderWithProviders(<PixelsPage />);
    await opened();
    const curtain = () => screen.getByRole("slider", { name: X.curtain });
    expect(curtain()).toHaveAttribute("aria-valuenow", "50");
    act(() => fireEvent.keyDown(curtain(), { key: "ArrowRight" }));
    expect(curtain()).toHaveAttribute("aria-valuenow", "55");
    act(() => fireEvent.keyDown(curtain(), { key: "a" }));
    act(() => fireEvent.keyDown(curtain(), { key: "End" }));
    expect(curtain()).toHaveAttribute("aria-valuenow", "100");
    // Drawn all the way over, only the picture as it was is left.
    expect(hrefs()).toHaveLength(1);
    act(() => fireEvent.keyDown(curtain(), { key: "Home" }));
    const block = (column: number, row: number) =>
      within(drawing()).getByRole("button", { name: fill(X.block, { column, row }) });
    act(() => fireEvent.keyDown(block(11, 7), { key: "ArrowDown" }));
    act(() => fireEvent.keyDown(block(11, 8), { key: "ArrowLeft" }));
    act(() => fireEvent.keyDown(block(10, 8), { key: "Tab" }));
    for (let k = 0; k < 12; k++)
      act(() => fireEvent.keyDown(within(drawing()).getByRole("button"), { key: "ArrowLeft" }));
    expect(block(1, 8)).toBeInTheDocument();
    press("Start again");
    expect(block(11, 7)).toBeInTheDocument();
    expect(curtain()).toHaveAttribute("aria-valuenow", "50");
  });

  it("sets up the cases", async () => {
    renderWithProviders(<PixelsPage />);
    await opened();
    await setUp(0);
    await waitFor(() => expect(status()).toBe(S.mean));
    expect(screen.getByRole("radio", { name: P.blocks.wikipedia })).toBeChecked();
    await setUp(2);
    await waitFor(() => expect(figure(P.bits)).toContain("34"));
    await setUp(4);
    await waitFor(() => expect(figure(P.size)).toContain("16.5"));
    await setUp(5);
    await waitFor(() => expect(status()).toBe(S.all));
    expect(screen.getByRole("radio", { name: P.blocks.edge })).toBeChecked();
  });

  it("previews the lake, without the controls", async () => {
    renderWithProviders(<PixelsPreview paused />);
    await screen.findByRole("img", { name: X.view_picture });
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
