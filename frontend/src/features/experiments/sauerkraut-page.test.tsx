/**
 * Sauerkraut, its page against the engine's defaults (`src/test/experiments.ts`): the drawings and every equation explained; every
 * sentence of the status with a setting that gives it; salt alone; the run, which ends after two weeks and begins anew; the check
 * cases' "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { DEFAULT_PLAY_CONTROLS_LABELS as PLAY } from "@eifi1/ui-kit";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SauerkrautPage, SauerkrautPreview } from "./sauerkraut-page";

const X = E.sauerkraut;
const P = X.play;
/** Hard spaces as plain ones, on both sides. */
const plain = (text: string | null) => (text ?? "").replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The kit's stat tiles have status regions of their own, so all of them are read. */
const says = (line: string, values: Record<string, string> = {}) =>
  expect(screen.getAllByRole("status").map((region) => plain(region.textContent))).toContain(plain(fill(line, values)));
const crock = () => screen.findByRole("img", { name: X.view_crock });
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const slide = (name: string, value: number) => act(() => void setSlider(name, value));

beforeEach(() => {
  mockExperiments();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the cabbage turns sour", () => {
  it("opens with fresh cabbage, the drawings and every equation explained", async () => {
    renderWithProviders(<SauerkrautPage />);
    expect(plain((await crock()).textContent)).toContain("pH 6.0");
    for (const name of [X.view_sour, X.view_trick]) expect(screen.getByLabelText(name)).toBeInTheDocument();
    // Four in the model, three in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    says(P.status.fresh, { hours: "1.5" });
  });

  it("stops the others first, then the early ones, and the late ones last", async () => {
    renderWithProviders(<SauerkrautPage />);
    await crock();
    slide(P.day, 1);
    says(P.status.souring, { ph: "5.1", hours: "1.9" });
    slide(P.day, 1.25);
    says(P.status.stopped, { day: "1.2" });
    slide(P.day, 4);
    says(P.status.late, { day: "1.2" });
    slide(P.day, 14);
    says(P.status.end, { ph: "4.0" });
  });

  it("says when the others hardly multiply any more", async () => {
    renderWithProviders(<SauerkrautPage />);
    await crock();
    slide(P.temp, 8);
    slide(P.day, 4.25);
    says(P.status.hardly, { ph: "4.5" });
  });

  it("never turns sour with salt alone", async () => {
    renderWithProviders(<SauerkrautPage />);
    const view = await crock();
    press(P.salt_only);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    slide(P.day, 14);
    says(P.status.salt, { ph: "6.0", hours: "1.5" });
    slide(P.salt, 5);
    says(P.status.salt, { ph: "6.0", hours: "2.4" });
    expect(screen.getByRole("slider", { name: P.start })).toBeDisabled();
    expect(screen.getByText(P.caption_salt)).toBeInTheDocument();
    expect(plain(view.textContent)).toContain("pH 6.0");
    press(P.with);
    says(P.status.fresh, { hours: "2.4" });
  });

  it("ends the run after two weeks and begins anew", async () => {
    renderWithProviders(<SauerkrautPage />);
    await crock();
    slide(P.day, 13.75);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    press(PLAY.run);
    // Half a second; a frame at a time, as each goes on from the one drawn before it.
    for (let frame = 0; frame < 40; frame++) act(() => void vi.advanceTimersByTime(16));
    expect(sliderText(P.day)).toMatch(/^14\.00/);
    press(PLAY.start);
    expect(sliderText(P.day)).toMatch(/^0\.0/);
  });

  it("stops the run once the reader is in the day's field", async () => {
    renderWithProviders(<SauerkrautPage />);
    await crock();
    press(P.salt_only);
    expect(screen.getByRole("button", { name: PLAY.pause })).toBeInTheDocument();
    act(() => fireEvent.focus(screen.getByRole("textbox", { name: `${P.day} (${P.day_unit})` })));
    expect(screen.queryByRole("button", { name: PLAY.pause })).not.toBeInTheDocument();
  });

  it("sets up the check cases", async () => {
    renderWithProviders(<SauerkrautPage />);
    await crock();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    says(P.status.salt, { ph: "6.0", hours: "2.0" });
    act(() => fireEvent.click(buttons[4]));
    says(P.status.stopped, { day: "1.2" });
    act(() => fireEvent.click(buttons[5]));
    says(P.status.end, { ph: "4.0" });
  });

  it("previews the crock, no controls", async () => {
    renderWithProviders(<SauerkrautPreview paused />);
    expect(await crock()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
