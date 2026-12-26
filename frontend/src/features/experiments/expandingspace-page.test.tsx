/**
 * The page of the stars that were too faint against a mocked engine whose answer is the real engine's
 * (`src/test/experiments.ts`): the drawings, every equation explained; matter alone, which does not fit; the three buttons;
 * the sliders and every status line; another point; a check case's "Set it up"; and the preview.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { ExpandingspacePage, ExpandingspacePreview } from "./expandingspace-page";

const X = E.expandingspace;
const P = X.play;

const plain = (text: string | null) => (text ?? "").replaceAll("\u00a0", " ");
const status = () =>
  plain(
    screen
      .getAllByRole("status")
      .map((element) => element.textContent)
      .join(" "),
  );
const light = () => screen.findByRole("img", { name: X.view_light });
/** The names carry hard spaces, which the page may give back as they are or as plain ones. */
const press = (name: string) =>
  act(() => void fireEvent.click(screen.getByRole("button", { name: (found) => plain(found) === plain(name) })));
const field = (name: string) => screen.getByRole("textbox", { name });
/** Types a value into a slider's number field. */
const type = (name: string, value: string) =>
  act(() => {
    fireEvent.change(field(name), { target: { value } });
    fireEvent.blur(field(name));
  });
const MATTER = `${P.matter} (%)`;
const DARK = `${P.dark} (%)`;

beforeEach(() => {
  mockExperiments();
});

describe("which universe the supernovae fit", () => {
  it("opens with matter alone, which does not fit, three drawings, every equation explained", async () => {
    renderWithProviders(<ExpandingspacePage />);
    await light();
    for (const name of [X.view_map, X.view_growth]) expect(screen.getByRole("img", { name })).toBeInTheDocument();
    // Five in the model, two in how it is computed, six check cases.
    expect(legends()).toHaveLength(13);
    expect(status()).toContain(`${P.pace.brakes} ${P.fit.not}`);
    expect(field(MATTER)).toHaveValue("100");
    expect(field(P.point)).toHaveValue("25");
  });

  it("sets the three universes of its buttons", async () => {
    renderWithProviders(<ExpandingspacePage />);
    await light();
    press(P.presets.mix_name);
    expect(status()).toContain(`${P.pace.turned} ${P.fit.fits}`);
    expect(field(MATTER)).toHaveValue("30");
    expect(field(DARK)).toHaveValue("70");
    press(P.presets.empty_name);
    expect(status()).toContain(`${P.pace.coasts} ${P.fit.not}`);
    press(P.presets.matter_name);
    expect(status()).toContain(`${P.pace.brakes} ${P.fit.not}`);
  });

  it("says so where the points only just fit, and where growth has always sped up", async () => {
    renderWithProviders(<ExpandingspacePage />);
    await light();
    type(MATTER, "0");
    type(DARK, "30");
    expect(status()).toContain(`${P.pace.always} ${P.fit.fits}`);
    type(DARK, "48");
    expect(status()).toContain(`${P.pace.always} ${P.fit.hardly}`);
    type(MATTER, "50");
    type(DARK, "25");
    expect(status()).toContain(`${P.pace.coasts} ${P.fit.not}`);
  });

  it("looks at another point", async () => {
    renderWithProviders(<ExpandingspacePage />);
    await light();
    type(P.point, "31");
    expect(field(P.point)).toHaveValue("31");
    type(P.point, "40");
    expect(field(P.point)).toHaveValue("31");
  });

  it("sets the universe of a check case up", async () => {
    renderWithProviders(<ExpandingspacePage />);
    await light();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => void fireEvent.click(buttons[0]));
    expect(field(MATTER)).toHaveValue("29");
    expect(field(DARK)).toHaveValue("71");
  });

  it("previews the two stars and the chart, no controls", async () => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      renderWithProviders(<ExpandingspacePreview paused />);
      expect(await light()).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
