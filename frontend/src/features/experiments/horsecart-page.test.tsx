/**
 * The page about the horse and the cart against the engine's defaults (`src/test/experiments.ts`): the drawings, every equation explained;
 * the two brought to a walk on faked frames; horse and cart taken as one; ice, where pushing less helps; a ground without grip; a check
 * case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { HorsecartPage, HorsecartPreview } from "./horsecart-page";

const X = E.horsecart;
const S = X.status;
/** Hard spaces as plain ones: the page's text and the locale's are compared alike. */
const plain = (words: string | null) => (words ?? "").replace(/\u00a0/g, " ");
const page = () => plain(document.body.textContent);
/** A sentence of the locale with its figures in. */
const filled = (words: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), words));
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const typeIn = (name: string, value: string) => {
  const field = () => screen.getByRole<HTMLInputElement>("textbox", { name });
  act(() => fireEvent.change(field(), { target: { value } }));
  act(() => fireEvent.blur(field()));
};
const pairs = () => screen.findByRole("img", { name: X.view_pairs });
const drawn = async () => plain((await pairs()).textContent);

/** Frames taken by hand: each lets 50 ms pass; the first one only sets the clock. */
function fakeFrames() {
  let now = 0;
  let waiting: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) => waiting.push(call));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  return (frames: number) => {
    for (let k = 0; k < frames; k += 1) {
      const calls = waiting;
      waiting = [];
      now += 50;
      act(() => calls.forEach((call) => call(now)));
    }
  };
}

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the cart that pulls back", () => {
  it("sets the three bodies apart with a sum each, every equation explained", async () => {
    renderWithProviders(<HorsecartPage />);
    const text = await drawn();
    // The pull stands on the cart and on the horse, the hooves' push on the horse and on the ground.
    expect(text.match(/750 N/g)).toHaveLength(2);
    expect(text.match(/1,000 N/g)).toHaveLength(2);
    for (const sum of ["+358 N", "+250 N", "−608 N"]) expect(text).toContain(`${X.view.sum} ${sum}`);
    for (const name of [X.view_scene, X.view_chart]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Two in the model, three in how it is computed, five check cases.
    expect(legends()).toHaveLength(10);
    expect(page()).toContain(plain(S.start));
  });

  it("takes horse and cart as one, and only the ground's forces are left", async () => {
    renderWithProviders(<HorsecartPage />);
    await pairs();
    pick(X.play.together);
    const text = await drawn();
    expect(text).toContain(X.view.together);
    expect(text).toContain(`${X.view.sum} +608 N`);
    expect(text).not.toContain("+358 N");
  });

  it("brings both to a walk, where every sum is naught", async () => {
    const pass = fakeFrames();
    renderWithProviders(<HorsecartPage />);
    await pairs();
    press("Start");
    pass(41);
    expect(page()).toMatch(/2\.\d km\/h\. The ground pushes the horse on with 1,000 N/);
    pass(80);
    expect(page()).toContain(filled(S.walk, { wheels: "392 N" }));
    const text = await drawn();
    expect(text.match(/392 N/g)).toHaveLength(6);
    expect(text).not.toMatch(/[+−]/);
  }, 180_000);

  it("lets the hooves slip on ice, and gets them going with less push", async () => {
    const pass = fakeFrames();
    renderWithProviders(<HorsecartPage />);
    await pairs();
    pick(X.play.grounds.ice);
    press("Start");
    pass(20);
    expect(page()).toContain(filled(S.stuck_slips, { push: "1,000 N", ground: "343 N", wheels: "392 N" }));
    typeIn(`${X.play.push_n} (N)`, "600");
    press("Start");
    pass(41);
    expect(page()).toMatch(/0\.\d km\/h\. The ground pushes the horse on with 600 N/);
  }, 180_000);

  it("leaves both where they are without grip, and with too weak a push", async () => {
    const pass = fakeFrames();
    renderWithProviders(<HorsecartPage />);
    await pairs();
    typeIn(`${X.play.push_n} (N)`, "300");
    press("Start");
    pass(20);
    expect(page()).toContain(filled(S.stuck, { ground: "300 N", wheels: "392 N" }));
    pick(X.play.grounds.smooth);
    press("Start");
    pass(20);
    expect(page()).toContain(plain(S.smooth));
    // The three pairs' six numbers and the three sums; they follow one another without a space, so no word boundary parts them.
    expect((await drawn()).match(/(?<![\d,.])0 N/g)).toHaveLength(9);
  }, 180_000);

  it("sets up a check case", async () => {
    renderWithProviders(<HorsecartPage />);
    await pairs();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(5);
    act(() => fireEvent.click(buttons[0]));
    const text = await drawn();
    expect(text).toContain("150 N");
    expect(text).toContain("24 N");
  });

  it("previews the bodies apart, no controls", async () => {
    renderWithProviders(<HorsecartPreview paused />);
    expect(await pairs()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
