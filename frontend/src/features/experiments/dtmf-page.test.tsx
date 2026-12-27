/**
 * The page of the keys with two tones against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`):
 * the two drawings, every equation explained; the 5 recognised in noise; each key; strong noise and a longer listen; too short
 * and too long a time; the sound off until asked; a check case's "Set it up"; and the preview.
 *
 * Read for a reader who asked for reduced motion, for whom a press is heard at once, so no frame has to be waited for; one
 * test runs the listening on faked frames.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { DtmfPage, DtmfPreview } from "./dtmf-page";

const T = E.dtmf;
const P = T.play;
const S = P.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const says = (line: string, values: Record<string, string> = {}) =>
  waitFor(() =>
    expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(fill(line, values)),
  );
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(() => fireEvent.click(button(name)));
/** Types a listening time: on its logarithmic track the slider's own place is no time. */
const listenFor = (ms: string) => {
  const field = screen.getByRole("textbox", { name: `${P.listen} (ms)` });
  fireEvent.change(field, { target: { value: ms } });
  fireEvent.blur(field);
};
const scene = () => screen.findByRole("img", { name: T.view_scene });

const motion = (reduced: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query === "(prefers-reduced-motion: reduce)",
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }));

beforeEach(() => {
  mockExperiments();
  motion(true);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the keys with two tones", () => {
  it("draws the telephone and the trick, every equation explained, and recognises the 5 in the noise", async () => {
    renderWithProviders(<DtmfPage />);
    await scene();
    expect(await screen.findByRole("img", { name: T.view_trick })).toBeInTheDocument();
    // Five in the model, one in how it is computed, six check cases.
    await waitFor(() => expect(legends()).toHaveLength(12));
    await says(S.right, { key: "5" });
    expect(button(fill(P.key, { key: "5" }))).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("recognises every other key", async () => {
    renderWithProviders(<DtmfPage />);
    await scene();
    for (const key of "12346789*0#") {
      press(fill(P.key, { key }));
      await says(S.right, { key });
    }
  });

  it("does not decide in ten times the noise, until it listens for longer", async () => {
    renderWithProviders(<DtmfPage />);
    await scene();
    setSlider(P.noise, "10");
    await says(S.rival, { share: "53.7" });
    listenFor("100");
    await says(S.right, { key: "5" });
  });

  it("cannot tell the rows apart too soon, and is deaf to a telephone off pitch too late", async () => {
    renderWithProviders(<DtmfPage />);
    await scene();
    setSlider(P.noise, "-30");
    listenFor("6");
    await says(S.rival, { share: "82.1" });
    setSlider(P.off, "1.5");
    listenFor("50");
    await says(S.faint);
    listenFor("25.6");
    await says(S.right, { key: "5" });
  });

  it("listens again to other noise", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    renderWithProviders(<DtmfPage />);
    await scene();
    press(P.dice);
    await says(S.right, { key: "5" });
    press(P.again);
    await says(S.right, { key: "5" });
  });

  it("listens for two seconds of the drawing before it names the key", async () => {
    motion(false);
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
    vi.stubGlobal("cancelAnimationFrame", () => {});
    renderWithProviders(<DtmfPage />);
    await scene();
    press(fill(P.key, { key: "1" }));
    await says(S.listening);
    let now = 1000;
    for (let i = 0; i < 400 && screen.queryByText(S.listening); i += 1) {
      now += 50;
      act(() => frames.splice(0).forEach((callback) => callback(now)));
    }
    await says(S.right, { key: "1" });
  });

  it("sets up the check case of the telephone off pitch", async () => {
    renderWithProviders(<DtmfPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[4]));
    await says(S.right, { key: "3" });
    expect(sliderText(P.off)).toMatch(/^1\.5\b/);
  });

  it("previews the telephone, no controls", async () => {
    renderWithProviders(<DtmfPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
