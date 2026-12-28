/**
 * The page of why leaves are green against the engine's defaults (`src/test/experiments.ts`): the leaf and its charts, every equation
 * explained; the leaves to choose and the autumn that runs; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { GreenleafPage, GreenleafPreview } from "./greenleaf-page";

const X = E.greenleaf;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const said = (kept: number, back: number, through: number, look: "green" | "yellow" | "pale") =>
  `${S.count.replace("{{kept}}", String(kept)).replace("{{back}}", String(back)).replace("{{through}}", String(through))} ${S[look]}`;
/** The kit's tiles have empty status regions of their own, so the line is found by its words. */
const says = (line: string) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(plain(line)),
  );
const leaf = () => screen.findByRole("img", { name: X.view_leaf });
const choose = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const setUp = async (index: number) => {
  const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
  expect(buttons).toHaveLength(6);
  act(() => fireEvent.click(buttons[index]));
};

/** Frames by hand, each a twentieth of a second: the page's clock stands until they come. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (length: number) => {
  for (let i = 0; i < length * 20; i += 1) {
    act(() => {
      now += 50;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
    });
  }
};

beforeEach(() => {
  mockExperiments();
  frames = [];
  now = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("why leaves are green", () => {
  it("draws the leaf and both charts, every equation explained, 79 of 100 green photons kept", async () => {
    renderWithProviders(<GreenleafPage />);
    const view = await leaf();
    expect(screen.getByRole("img", { name: X.view_spectrum })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_amount })).toBeInTheDocument();
    // Two in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(10);
    await says(said(79, 10, 11, "green"));
    expect(within(view).getByText(X.scene.kept.replace("{{n}}", "96"))).toBeInTheDocument();
    expect(within(view).getByText(X.scene.kept.replace("{{n}}", "91"))).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: X.play.leaves.usual })).toBeChecked();
  });

  it("shows a dark leaf, one without its chlorophyll and one without any pigment", async () => {
    renderWithProviders(<GreenleafPage />);
    await leaf();
    choose(X.play.leaves.dark);
    await says(said(90, 6, 4, "green"));
    choose(X.play.leaves.autumn);
    await says(said(38, 29, 33, "yellow"));
    setSlider(X.play.carotenoids, 0);
    await says(said(11, 42, 47, "pale"));
    expect(screen.getByRole("radio", { name: X.play.leaves.autumn })).not.toBeChecked();
  });

  it("yellows as the autumn runs, and rests once the chlorophyll is gone", { timeout: 180_000 }, async () => {
    renderWithProviders(<GreenleafPage />);
    await leaf();
    act(() => fireEvent.click(screen.getByRole("button", { name: DEFAULT_PLAY_CONTROLS_LABELS.restart })));
    passSeconds(10);
    await says(said(38, 29, 33, "yellow"));
    expect(screen.getByRole("radio", { name: X.play.leaves.autumn })).toBeChecked();
  });

  it("sets up the thick leaf and the bare one", async () => {
    renderWithProviders(<GreenleafPage />);
    await leaf();
    await setUp(2);
    await says(said(90, 6, 4, "green"));
    await setUp(3);
    await says(said(22, 37, 41, "yellow"));
  });

  it("previews the leaf, no controls", async () => {
    renderWithProviders(<GreenleafPreview paused />);
    expect(await leaf()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
