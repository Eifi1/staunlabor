/**
 * The light mill's page against the engine's defaults (`src/test/experiments.ts`): the bulb and its two charts, every equation explained; the
 * wheel gathering speed and put at its end speed; every sentence of the status line; the check cases' "Set it up"; and the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { LightmillPage, LightmillPreview } from "./lightmill-page";

const X = E.lightmill;
const S = X.play.status;
const plain = (text: string | null | undefined) => (text ?? "").replaceAll("\u00a0", " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** The line beside the drawing: the kit's tiles have empty status regions of their own, so it is found by its words. */
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => plain(element.textContent))).toContain(
      plain(fill(line, values)),
    ),
  );
const bulb = () => screen.findByRole("img", { name: X.view_scene });
/** The wheel's speed as the drawing writes it, above its unit. */
const speed = (drawing: HTMLElement) => {
  const words = [...drawing.querySelectorAll("text")].map((text) => text.textContent);
  return Number(words[words.indexOf(X.scene.rpm) - 1]);
};
/** The pressure's track is one of powers of ten, so its value is typed. */
const pressure = (value: string) => {
  const field = screen.getByRole("textbox", { name: `${X.play.pressure} (Pa)` });
  act(() => {
    fireEvent.change(field, { target: { value } });
    fireEvent.blur(field);
  });
};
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

describe("the light mill", () => {
  it("draws the bulb and the charts, every equation explained", async () => {
    renderWithProviders(<LightmillPage />);
    expect(await bulb()).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_chart })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_rim })).toBeInTheDocument();
    // Two in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    await says(S.flees, { times: "104", rpm: "13.8" });
  });

  it("gathers speed from rest, and jumps to its end speed when asked", async () => {
    renderWithProviders(<LightmillPage />);
    const drawing = await bulb();
    expect(speed(drawing)).toBe(0);
    passSeconds(5);
    expect(speed(drawing)).toBeGreaterThan(1);
    expect(speed(drawing)).toBeLessThan(5);
    act(() => fireEvent.click(screen.getByRole("button", { name: X.play.to_end })));
    expect(speed(drawing)).toBe(13.8);
    expect(screen.getByRole("button", { name: X.play.to_end })).toBeDisabled();
  }, 180_000);

  it("says why the wheel stays still: too little gas, too much, no light, or too weak a push at any pressure", async () => {
    renderWithProviders(<LightmillPage />);
    await bulb();
    pressure("0.01");
    await says(S.too_thin);
    pressure("500");
    await says(S.too_dense);
    setSlider(X.play.gap, "0.1");
    await says(S.too_weak);
    setSlider(X.play.light, "0");
    await says(S.dark);
  });

  it("lets the light win where there is neither friction nor much gas", async () => {
    renderWithProviders(<LightmillPage />);
    await bulb();
    setSlider(X.play.friction, "0");
    pressure("0.001");
    await says(S.light_wins, { rpm: "141.5" });
  });

  it("sets up a check's mill, already at its end speed", async () => {
    renderWithProviders(<LightmillPage />);
    const drawing = await bulb();
    await setUp(3);
    await waitFor(() => expect(speed(drawing)).toBe(18.8));
    await setUp(2);
    await says(S.too_thin);
  });

  it("previews the wheel at its end speed, no controls", async () => {
    renderWithProviders(<LightmillPreview paused />);
    expect(speed(await bulb())).toBe(13.8);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
