/**
 * One wire, two shapes' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the picture, the plan and the trick's
 * cut, every equation explained; the square from the front eye point, the
 * circle from the back one, neither from the side; still the square 1° round,
 * no longer 2° round; a star in front; the check cases' "Set it up"; and the
 * preview.
 *
 * The twin waits for its Run button, so no frame runs.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CylinderPage, CylinderPreview } from "./cylinder-page";

const C = E.cylinder;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{{${key}}}`, value), line);
const statuses = () => screen.getAllByRole("status").map((element) => element.textContent);
const press = (name: string) => act(() => fireEvent.click(screen.getByRole("button", { name })));
const seen = () => screen.findByRole("img", { name: C.view_seen });

beforeEach(() => {
  mockExperiments();
});

describe("one wire, two shapes", () => {
  it("draws the picture, the plan and the cut, every equation explained, the square from the front", async () => {
    renderWithProviders(<CylinderPage />);
    await seen();
    expect(screen.getByRole("img", { name: C.view_plan })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: C.view_cut })).toBeInTheDocument();
    // Four in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(12);
    expect(statuses()).toContain(C.play.seen.square);
    expect(sliderText(C.play.around)).toMatch(/^0\.0\b/);
    expect(screen.getByText(C.sweet.numbers)).toBeInTheDocument();
    expect(screen.getByText(C.model.meet_numbers)).toBeInTheDocument();
    // The cut at the square's corner: 21.2 and 15.0 cm from the axis cross 17.2 cm forward, 17.6 cm out.
    const cut = (minus: string) =>
      fill(C.trick.caption, { phi: "45.0", front: "21.2", back: "15.0", z: `${minus}17.2`, r: "17.6" });
    expect(screen.getByText((text) => text === cut("−") || text === cut("-"))).toBeInTheDocument();
  });

  it("is the circle from the back, neither from the side, and the square again from the front", async () => {
    renderWithProviders(<CylinderPage />);
    await seen();
    press(C.play.to_back);
    await waitFor(() => expect(statuses()).toContain(C.play.seen.circle));
    press(C.play.to_side);
    await waitFor(() => expect(statuses()).toContain(fill(C.play.neither, { front: "16.8", back: "15.0" })));
    expect(sliderText(C.play.around)).toMatch(/^90\.0\b/);
    press(C.play.to_front);
    await waitFor(() => expect(statuses()).toContain(C.play.seen.square));
  });

  it("is still the square 1° round and no longer 2° round", async () => {
    renderWithProviders(<CylinderPage />);
    await seen();
    act(() => setSlider(C.play.around, "1"));
    await waitFor(() => expect(sliderText(C.play.around)).toMatch(/^1\.0\b/));
    expect(statuses()).toContain(C.play.seen.square);
    act(() => setSlider(C.play.around, "2"));
    await waitFor(() => expect(statuses()).not.toContain(C.play.seen.square));
  });

  it("shows a star from the front once the star is chosen there", async () => {
    renderWithProviders(<CylinderPage />);
    await seen();
    const stars = screen.getAllByRole("radio", { name: C.play.shapes.star });
    act(() => fireEvent.click(stars[0]));
    await waitFor(() => expect(statuses()).toContain(C.play.seen.star));
    press(C.play.to_back);
    await waitFor(() => expect(statuses()).toContain(C.play.seen.circle));
  });

  it("sets up the check cases: the star and the small circle from the back, and the side", async () => {
    renderWithProviders(<CylinderPage />);
    await seen();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(C.play.around)).toMatch(/^180\.0\b/));
    expect(statuses()).toContain(C.play.seen.circle);
    expect(sliderText(C.play.back_width)).toMatch(/^20\b/);
    act(() => fireEvent.click(buttons[4]));
    await waitFor(() => expect(sliderText(C.play.around)).toMatch(/^90\.0\b/));
    expect(statuses()).toContain(fill(C.play.neither, { front: "16.8", back: "15.0" }));
  });

  it("previews the picture with the reader walking round, no controls", async () => {
    renderWithProviders(<CylinderPreview paused />);
    expect(await seen()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
