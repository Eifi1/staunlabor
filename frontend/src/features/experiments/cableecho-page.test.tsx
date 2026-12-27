/**
 * The cable's page against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings,
 * every equation explained; what each fault sends back; a wrong speed and both ends; the blind spot; the pulse sent anew;
 * the check cases' "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CableechoPage, CableechoPreview } from "./cableecho-page";

const X = E.cableecho;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
/** An expected text as the search by text reads the page's: its no-break spaces as plain ones. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");
const status = () =>
  screen
    .getAllByRole("status")
    .map((element) => element.textContent)
    .join(" ");
const pick = (name: string) => act(() => fireEvent.click(screen.getByRole("radio", { name })));
const scene = () => screen.findByRole("img", { name: X.view_scene });

beforeEach(() => {
  mockExperiments();
});

describe("where the cable is broken", () => {
  it("draws the cable, the trace and the trick, every equation explained, the echo back after 12 µs", async () => {
    renderWithProviders(<CableechoPage />);
    await scene();
    expect(screen.getByRole("img", { name: X.view_trick })).toBeInTheDocument();
    // Three in the model, one in how it is computed, one in the trick, six check cases.
    expect(legends()).toHaveLength(11);
    expect(status()).toContain(fill(S.open, { us: "12.0", percent: "49", m: "1,025" }));
    expect(screen.getByText(plain(fill(X.scene.open, { m: "1,025" })))).toBeInTheDocument();
  });

  it("tells a short, a joint, a leak and a sound cable apart", async () => {
    renderWithProviders(<CableechoPage />);
    await scene();
    // Without a resistance of its own the fault's slider rests.
    expect(screen.getByRole("slider", { name: X.play.ohm })).toBeDisabled();
    pick(X.play.kinds.short);
    expect(status()).toContain(fill(S.short, { us: "12.0", percent: "49", m: "1,025" }));
    pick(X.play.kinds.joint);
    expect(status()).toContain(fill(S.joint, { us: "12.0", percent: "16", m: "1,025" }));
    pick(X.play.kinds.leak);
    expect(status()).toContain(fill(S.leak, { us: "12.0", percent: "16", m: "1,025" }));
    pick(X.play.kinds.sound);
    expect(status()).toContain(fill(S.sound, { us: "35.1", percent: "13", m: "3,000" }));
    expect(screen.getByText(X.play.both_none)).toBeInTheDocument();
  });

  it("points 54 m too far at a speed set too high, and both ends give it away", async () => {
    renderWithProviders(<CableechoPage />);
    await scene();
    setSlider(X.play.set_factor, 0.6);
    expect(status()).toContain(fill(S.too_far, { off: "54" }));
    expect(screen.getByText(plain(fill(X.scene.shows, { m: "1,079" })))).toBeInTheDocument();
    expect(screen.getByText(plain(fill(X.play.far_note, { sum: "3,158", length: "3,000" })))).toBeInTheDocument();
    setSlider(X.play.set_factor, 0.5);
    expect(status()).toContain(S.too_near.split("{{")[0]);
  });

  it("hides a fault close by behind the pulse, and keeps the fault on a cable made shorter", async () => {
    renderWithProviders(<CableechoPage />);
    await scene();
    setSlider(X.play.place_m, 40);
    expect(status()).toContain(S.blind.split("{{")[0]);
    setSlider(X.play.place_m, 2000);
    setSlider(X.play.length_m, 1000);
    expect(sliderText(X.play.place_m)).toMatch(/^990/);
  });

  it("calls the open end of a short, fast cable hidden too, behind a long pulse", async () => {
    renderWithProviders(<CableechoPage />);
    await scene();
    pick(X.play.kinds.sound);
    setSlider(X.play.length_m, 200);
    setSlider(X.play.factor, 0.9);
    setSlider(X.play.width_us, 2);
    expect(status()).toContain(fill(S.blind, { us: "1.5" }));
  });

  it("sends the pulse anew from the time naught", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<CableechoPage />);
      await scene();
      expect(screen.getByText("38.3 µs")).toBeInTheDocument();
      act(() => fireEvent.click(screen.getByRole("button", { name: "Start" })));
      expect(screen.getByText("0.0 µs")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sets the check cases up", async () => {
    renderWithProviders(<CableechoPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[3]));
    expect(status()).toContain(fill(S.joint, { us: "12.0", percent: "50", m: "1,025" }));
    act(() => fireEvent.click(buttons[0]));
    expect(sliderText(X.play.length_m)).toMatch(/^1,?524/);
    expect(status()).toContain(fill(S.too_far, { off: "15" }));
  });

  it("previews the pulse on its way, no controls", async () => {
    renderWithProviders(<CableechoPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
