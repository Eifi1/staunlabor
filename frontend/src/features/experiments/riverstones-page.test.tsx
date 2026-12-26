/**
 * The page of the river that sorts its stones against mocked defaults (`src/test/experiments.ts`), the figures from the browser port:
 * the drawings, every equation explained; the stone's way to where it lies, on faked frames; a boulder too heavy, mud, sand and a soft
 * stone; a place on the way; a check case's "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { RiverstonesPage, RiverstonesPreview } from "./riverstones-page";

const X = E.riverstones;
const P = X.play;
const S = X.status;
let frames: FrameRequestCallback[] = [];
let clock = 0;

const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
/** Every status line of the page: its own, and the stat tiles' empty ones. */
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => plain(element.textContent))
    .join(" ");
const drawn = () => screen.findByRole("img", { name: X.river.view });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));

/** Runs the page's animation for so many frames of 50 ms. */
function pass(count: number) {
  for (let k = 0; k < count; k += 1) {
    const due = frames;
    frames = [];
    clock += 50;
    act(() => due.forEach((frame) => frame(clock)));
  }
}

const REST = fill(S.rest, { km: "61.2", size: "135", left: "15.9" });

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

describe("the river that sorts its stones", () => {
  it("opens with a sharp-edged stone at the source, every equation explained", async () => {
    renderWithProviders(<RiverstonesPage />);
    expect(await drawn()).toBeInTheDocument();
    expect(status()).toContain(fill(S.start, { size: "200" }));
    expect(screen.getByRole("img", { name: X.zones.view })).toBeInTheDocument();
    // Four in the model, six check cases.
    expect(legends()).toHaveLength(10);
  });

  it("sends the stone off at the reader's word, and it stops by itself where it lies", async () => {
    renderWithProviders(<RiverstonesPage />);
    await drawn();
    act(() => fireEvent.click(screen.getByRole("button", { name: /^start$/i })));
    pass(20);
    expect(status()).toContain("corners are wearing off");
    pass(110);
    expect(status()).toContain(REST);
    expect(screen.queryByRole("button", { name: /pause/i })).not.toBeInTheDocument();
  });

  it("leaves a boulder of a metre at the source and carries mud to the sea", async () => {
    renderWithProviders(<RiverstonesPage />);
    await drawn();
    setSlider(P.stone, "1000");
    expect(status()).toContain(fill(S.stuck, { largest: "774" }));
    choose(P.kinds.mud);
    setSlider(P.km, "100");
    expect(status()).toContain(fill(S.floats, { km: "100.0", size: "0.020" }));
    setSlider(P.km, "200");
    expect(status()).toContain(fill(S.sea, { size: "0.020", left: "100" }));
  });

  it("rolls sand without wear, and a stone round after its corners", async () => {
    renderWithProviders(<RiverstonesPage />);
    await drawn();
    setSlider(P.km, "40");
    expect(status()).toContain("round and");
    choose(P.kinds.sand);
    setSlider(P.km, "150");
    expect(status()).toContain(fill(S.sand, { km: "150.0", size: "1.0" }));
  });

  it("goes no further than the stone's end, and shows at once where a deeper flood takes it", async () => {
    renderWithProviders(<RiverstonesPage />);
    await drawn();
    setSlider(P.km, "150");
    expect(status()).toContain(REST);
    setSlider(P.depth, "5");
    expect(status()).toMatch(/^.*Kilometre 1\d\d\.\d: here the stone stays/);
  });

  it("sets up a check case: the stone at the end of its way", async () => {
    renderWithProviders(<RiverstonesPage />);
    await drawn();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    expect(status()).toContain(REST);
  });

  it("previews the river, no controls", async () => {
    renderWithProviders(<RiverstonesPreview paused />);
    expect(await drawn()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
