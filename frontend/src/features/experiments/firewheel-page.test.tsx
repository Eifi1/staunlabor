/**
 * The Catherine wheel's page against the engine's defaults (`src/test/experiments.ts`): the wheel and both charts, every equation
 * explained; the run on hand-made frames from the lighting to the standstill; one rocket, no air, too much friction; the check cases'
 * "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { FirewheelPage, FirewheelPreview } from "./firewheel-page";

const F = E.firewheel;
const S = F.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
/** A sentence's words around its values, as a pattern: the clock's numbers depend on how many frames were lost at the start. */
const around = (line: string) =>
  new RegExp(
    `^${plain(line)
      .split(/\{\{\w+\}\}/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("[\\d.,]+")}$`,
  );
/** The page's own line: the kit's tiles have empty status regions of their own. */
const lines = () => screen.getAllByRole("status").map((element) => plain(element.textContent));
const says = (line: string) => expect(lines().filter((text) => around(line).test(text))).toHaveLength(1);
const wheel = () => screen.findByRole("img", { name: F.view_wheel });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const toggle = (name: string) => act(() => fireEvent.click(screen.getByRole("switch", { name })));

/** Frames by hand, each a twentieth of a second. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const passSeconds = (seconds: number) => {
  for (let i = 0; i < seconds * 20; i += 1) {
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

describe("the Catherine wheel", () => {
  it("draws the wheel and both charts, every equation explained", async () => {
    renderWithProviders(<FirewheelPage />);
    expect(await wheel()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_run })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: F.view_balance })).toBeInTheDocument();
    expect(screen.getByTestId("top")).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
  });

  it("gets faster, is held by the air, runs down and stands", async () => {
    renderWithProviders(<FirewheelPage />);
    await wheel();
    press(PLAY.restart);
    passSeconds(1);
    says(S.faster);
    passSeconds(4);
    says(S.held);
    expect(plain((await wheel()).textContent)).toContain("10.9 turns/s");
    passSeconds(5);
    says(S.slower);
    passSeconds(8);
    says(S.stands);
  }, 180_000);

  it("turns slower with one rocket, and nothing holds it without air", async () => {
    renderWithProviders(<FirewheelPage />);
    await wheel();
    press(PLAY.restart);
    passSeconds(6);
    toggle(F.play.second);
    expect(plain((await wheel()).textContent)).toContain("7.6 turns/s");
    toggle(F.play.air);
    says(S.airless);
    expect(screen.queryByTestId("top")).not.toBeInTheDocument();
  }, 180_000);

  it("does not start against too much friction", async () => {
    renderWithProviders(<FirewheelPage />);
    await wheel();
    press(PLAY.restart);
    passSeconds(2);
    setSlider(F.play.friction_mnm, 200);
    says(S.stuck);
    passSeconds(8);
    says(S.stuck_out);
  }, 180_000);

  it("sets up the two motors without air and lights them anew", async () => {
    renderWithProviders(<FirewheelPage />);
    await wheel();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    passSeconds(1);
    says(S.airless);
    passSeconds(3);
    says(S.free);
  }, 180_000);

  it("previews the wheel, no controls", async () => {
    renderWithProviders(<FirewheelPreview paused />);
    expect(plain((await wheel()).textContent)).toContain("10.3 turns/s");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
