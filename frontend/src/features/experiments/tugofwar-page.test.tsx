/**
 * The page of two on the ice and a rope against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the three drawings, every equation explained; the two meeting in
 * their centre of mass whoever hauls; the wood that holds them, the pull that makes one slip, the
 * light one who wins on wood; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { useTried } from "./tried";
import { TugofwarPage, TugofwarPreview } from "./tugofwar-page";

const W = E.tugofwar;
const P = W.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const status = () => screen.getAllByRole("status").map((element) => element.textContent);
const says = (text: string) => waitFor(() => expect(status()).toContain(text));
const ice = () => screen.findByRole("img", { name: W.view_ice });
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const stand = (label: string, floor: string) =>
  act(() => fireEvent.change(screen.getByLabelText(label), { target: { value: floor } }));

/** Frames by hand: each call lets `ms` pass in one frame. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const pass = (ms: number) =>
  act(() => {
    now += ms;
    const due = frames;
    frames = [];
    due.forEach((frame) => frame(now));
  });
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) pass(50);
};
/** Restart also starts, from the two's places, whatever the kit calls Run just then. */
const start = () => act(() => fireEvent.click(screen.getByRole("button", { name: "Start again" })));

beforeEach(() => {
  useTried.getState().forget();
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

describe("two on the ice and a rope", () => {
  it("draws the two and both charts, every equation explained, and waits for the reader", async () => {
    renderWithProviders(<TugofwarPage />);
    expect(await ice()).toBeInTheDocument();
    for (const name of [W.view_way, W.view_spot]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    await says(fill(S.ready_left, { pull: "40" }));
    expect(screen.queryByText(P.tiles.heat)).not.toBeInTheDocument();
  });

  it("brings the two together in their centre of mass, whoever hauls", async () => {
    renderWithProviders(<TugofwarPage />);
    await ice();
    const met = fill(S.met_smooth, { left: "6.00", right: "3.00" });
    start();
    passSeconds(1);
    await says(S.slide_both);
    passSeconds(4);
    await says(met);
    pick(P.haulers.right);
    await says(fill(S.ready_right, { pull: "40" }));
    start();
    passSeconds(5);
    await says(met);
  });

  it("holds both on wood until the pull is strong enough for the lighter to slide", async () => {
    renderWithProviders(<TugofwarPage />);
    await ice();
    stand(P.floor_left, "wood");
    stand(P.floor_right, "wood");
    await says(fill(S.stuck, { pull: "40", hold_left: "353", hold_right: "706" }));
    act(() => fireEvent.click(screen.getByRole("button", { name: P.slip })));
    expect(sliderText(P.pull)).toMatch(/^354\b/);
    expect(screen.queryByRole("button", { name: P.slip })).not.toBeInTheDocument();
    start();
    passSeconds(4);
    await says(fill(S.met_left, { gap: "9.0" }));
  });

  it("lets forty kilograms on wood draw in eighty on ice", async () => {
    renderWithProviders(<TugofwarPage />);
    await ice();
    stand(P.floor_left, "wood");
    stand(P.floor_right, "shoes_ice");
    setSlider(P.pull, "100");
    start();
    passSeconds(1);
    await says(S.slide_right);
    passSeconds(5);
    await says(fill(S.met_right, { gap: "9.0" }));
  });

  it("tells where the centre of mass was once friction has shifted the spot", async () => {
    renderWithProviders(<TugofwarPage />);
    await ice();
    stand(P.floor_left, "skates");
    stand(P.floor_right, "skates");
    expect(screen.getByText(P.tiles.heat)).toBeInTheDocument();
    start();
    passSeconds(6);
    await says(fill(S.met_ground, { left: "6.53", right: "2.47", center: "6.00" }));
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<TugofwarPage />);
    await ice();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    await waitFor(() => expect(sliderText(P.left_kg)).toMatch(/^58\b/));
    expect(sliderText(P.right_kg)).toMatch(/^78\b/);
    act(() => fireEvent.click(buttons[4]));
    // 600 N are under the 706 N on the right, but over the 353 N on the left: that one will slide.
    await says(fill(S.ready_left, { pull: "600" }));
  });

  it("previews the two, no controls", async () => {
    renderWithProviders(<TugofwarPreview paused />);
    expect(await ice()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
