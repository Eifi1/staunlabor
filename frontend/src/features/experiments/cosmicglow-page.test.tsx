/**
 * The page of the oldest light against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the
 * drawings, every equation explained; the slider from the glowing sky through the dark to today; the black body that misses
 * the measured points and the one that fits; the check cases' "Set it up"; the preview.
 *
 * The run waits for its button, so no frame has to be waited for.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { CosmicglowPage, CosmicglowPreview } from "./cosmicglow-page";

const X = E.cosmicglow;
const P = X.play;
/** Found as the library reads a text: its hard spaces as plain ones. */
const plain = (text: string) => text.replace(/\u00a0/g, " ");
const fill = (line: string, values: Record<string, string>) =>
  plain(Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line));
const scene = () => screen.findByRole("img", { name: X.view_glow });
/** Types a stretch into the slider's field: the track itself runs in logarithms. */
const stretch = (value: string) => {
  const field = screen.getByRole("textbox", { name: `${P.stretch} (×)` });
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};
const status = (era: keyof typeof P.status, temperature: string) => fill(P.status[era], { temperature });

beforeEach(() => {
  mockExperiments();
});

describe("the oldest light", () => {
  it("draws the skies and the measurement, every equation explained, and starts with a glowing sky", async () => {
    renderWithProviders(<CosmicglowPage />);
    const view = within(await scene());
    expect(view.getByText("0.98 µm · 2,968 K")).toBeInTheDocument();
    expect(view.getByText(X.scene.receiver)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: X.view_firas })).toBeInTheDocument();
    // Four in the model, one in how it is computed, six check cases.
    expect(legends()).toHaveLength(11);
    expect(screen.getByText(status("glowing", "2,968"))).toBeInTheDocument();
  });

  it("goes dark for an eye, and ends as microwaves today", async () => {
    renderWithProviders(<CosmicglowPage />);
    const view = within(await scene());
    stretch("10");
    expect(await screen.findByText(status("infrared", "297"))).toBeInTheDocument();
    stretch("1050");
    expect(await screen.findByText(status("microwave", "2.83"))).toBeInTheDocument();
    // The track's last step is today, not a rounding short of it.
    setSlider(P.stretch, screen.getByRole("slider", { name: P.stretch }).getAttribute("max")!);
    expect(await screen.findByText(status("today", "2.73"))).toBeInTheDocument();
    expect(view.getByText("1.06 mm · 2.73 K")).toBeInTheDocument();
  });

  it("lays a black body over the points: 3 K misses them, 2.725 K goes through", async () => {
    renderWithProviders(<CosmicglowPage />);
    await scene();
    expect(screen.getByText(fill(P.misses, { kelvin: "3.000", misfit: "23.6" }))).toBeInTheDocument();
    setSlider(P.guess, "2.725");
    expect(await screen.findByText(fill(P.fits, { kelvin: "2.725" }))).toBeInTheDocument();
  });

  it("sets up today, the measured temperature and the far cloud", async () => {
    renderWithProviders(<CosmicglowPage />);
    await scene();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    act(() => fireEvent.click(buttons[0]));
    expect(await screen.findByText(status("today", "2.73"))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[2]));
    await waitFor(() => expect(sliderText(P.guess)).toMatch(/^2\.725/));
    // The black body's case leaves the sky as it was.
    expect(screen.getByText(status("today", "2.73"))).toBeInTheDocument();
    act(() => fireEvent.click(buttons[3]));
    expect(await screen.findByText(status("infrared", "9.32"))).toBeInTheDocument();
  });

  it("previews the skies, no controls", async () => {
    renderWithProviders(<CosmicglowPreview paused />);
    expect(await scene()).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
  });
});
