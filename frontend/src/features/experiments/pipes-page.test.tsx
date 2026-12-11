/**
 * The organ pipes' page against a mocked engine whose answer is the real
 * engine's (`src/test/experiments.ts`): the pipe, the ladder of its tones and
 * the trick's lines; the cap that lowers the tone nearly an octave and lets the
 * answer out; the jump to the octave and the twelfth as the bellows presses
 * harder, and silence with too little wind; the tin pipes; the check cases'
 * "Set it up"; the sound off until asked; and the preview.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments, setSlider, sliderText } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { PipesPage, PipesPreview } from "./pipes-page";
import { useTried } from "./tried";
import fixtures from "./test-fixtures.json";
import { MODES, cents, figures, modeHz, type Pipe } from "./simulate/pipes";

const P = E.pipes;
const START = fixtures.defaults.pipes as { pipe: Pipe; tin: Pipe[]; pressure_pa: number };

const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
/** The play card's line under its drawings: the tone and its name, or why it is silent. */
const status = () => screen.getAllByRole("status").find((element) => element.closest(".side-views"))?.textContent;
const pipeView = (state: string) => screen.getByRole("img", { name: fill(P.view_pipe, { state }) });
/** Types a value into a slider's number box, as a reader does on a logarithmic
 *  track, whose own input holds a position, not the value. */
const typeIn = (name: string, unit: string, value: string) => {
  const box = screen.getByRole("textbox", { name: `${name} (${unit})` });
  fireEvent.change(box, { target: { value } });
  fireEvent.blur(box);
};

beforeEach(() => {
  useTried.getState().forget();
  mockExperiments();
});

describe("the organ pipes", () => {
  it("draws the pipe, the ladder of its tones and the trick's lines, every equation explained", async () => {
    renderWithProviders(<PipesPage />);
    expect(await screen.findByRole("img", { name: fill(P.view_pipe, { state: P.state_open }) })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_ladder })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: P.view_trick })).toBeInTheDocument();
    expect(sliderText(P.play.length)).toMatch(/^50\.0\b/);
    expect(sliderText(P.play.pressure)).toMatch(/^80\b/);
    expect(screen.getByRole("radio", { name: P.play.wood })).toBeChecked();
    // Six in what happens, two in how it is computed, one for each of the six check cases.
    expect(legends()).toHaveLength(14);
    // The wooden pipe, open, at 80 Pa: 281.3 Hz, C♯4 and 25 cents up.
    expect(status()).toBe(fill(P.play.status.lowest, { hz: "281.3", note: "C♯4", cents: "+25" }));
    expect(screen.getByText(P.model.open)).toBeInTheDocument();
    expect(screen.getByText(P.sweet.numbers)).toBeInTheDocument();
  });

  it("sounds nearly an octave lower once capped, and then lets the answer out", async () => {
    renderWithProviders(<PipesPage />);
    await screen.findByRole("img", { name: fill(P.view_pipe, { state: P.state_open }) });
    expect(screen.queryByText(P.play.verdict)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: P.play.cap }));
    expect(await screen.findByText(P.play.verdict)).toBeInTheDocument();
    expect(pipeView(P.state_stopped)).toBeInTheDocument();
    expect(status()).toBe(fill(P.play.status.lowest, { hz: "145.0", note: "D3", cents: "−22" }));
    expect(screen.getByText("1,147")).toBeInTheDocument();
    const open = modeHz(START.pipe, 1);
    const stopped = modeHz({ ...START.pipe, stopped: true }, 1);
    expect(Math.round(cents(stopped, open))).toBe(1147);
  });

  it("jumps an octave when the bellows presses past 423 Pa, and falls silent with too little wind", async () => {
    renderWithProviders(<PipesPage />);
    await screen.findByRole("img", { name: fill(P.view_pipe, { state: P.state_open }) });
    typeIn(P.play.pressure, "Pa", "430");
    await waitFor(() => expect(sliderText(P.play.pressure)).toMatch(/^430\b/));
    expect(status()).toBe(fill(P.play.status.over, { hz: "562.6", note: "C♯5", cents: "+25", partial: "2" }));
    expect(figures(START.pipe, 423).mode).toBe(1);
    typeIn(P.play.pressure, "Pa", "20");
    await waitFor(() => expect(status()).toBe(fill(P.play.status.little, { from: "47" })));
  });

  it("jumps a twelfth when capped and blown at 200 Pa, as the check case sets it up", async () => {
    renderWithProviders(<PipesPage />);
    await screen.findByRole("img", { name: fill(P.view_pipe, { state: P.state_open }) });
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    expect(buttons).toHaveLength(6);
    fireEvent.click(buttons[2]);
    await waitFor(() => expect(sliderText(P.play.pressure)).toMatch(/^200\b/));
    expect(screen.getByRole("switch", { name: P.play.cap })).toBeChecked();
    expect(status()).toBe(fill(P.play.status.over, { hz: "435.1", note: "A4", cents: "−20", partial: "3" }));
  });

  it("offers the four tin pipes, C5 to C6, each at its own length", async () => {
    renderWithProviders(<PipesPage />);
    await screen.findByRole("img", { name: fill(P.view_pipe, { state: P.state_open }) });
    for (const name of ["C5", "E5", "G5", "C6"]) {
      expect(screen.getByRole("radio", { name: fill(P.play.tin, { note: name }) })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("radio", { name: fill(P.play.tin, { note: "C6" }) }));
    await waitFor(() => expect(sliderText(P.play.length)).toMatch(/^12\.8\b/));
    expect(sliderText(P.change.diameter)).toMatch(/^1\.9\b/);
    expect(status()).toBe(fill(P.play.status.lowest, { hz: "1,049.0", note: "C6", cents: "+4" }));
    // Lengthened, it is the twin's own pipe again: no preset chosen.
    setSlider(P.play.length, "30");
    await waitFor(() => expect(sliderText(P.play.length)).toMatch(/^30\.0\b/));
    expect(screen.getByRole("radio", { name: fill(P.play.tin, { note: "C6" }) })).not.toBeChecked();
  });

  it("keeps the sound off until asked, and names the strobe's slowness and the resonances followed as its words say", async () => {
    renderWithProviders(<PipesPage />);
    await screen.findByRole("img", { name: fill(P.view_pipe, { state: P.state_open }) });
    expect(screen.getByRole("switch", { name: E.play.sound })).not.toBeChecked();
    expect(screen.queryByRole("slider", { name: P.play.volume })).not.toBeInTheDocument();
    expect(screen.getByText(fill(P.play.caption, { seconds: "2" }))).toBeInTheDocument();
    expect(MODES).toBe(8);
  });

  it("previews the wooden pipe sounding, no controls", async () => {
    renderWithProviders(<PipesPreview paused />);
    expect(await screen.findByRole("img", { name: fill(P.view_pipe, { state: P.state_open }) })).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: P.view_ladder })).not.toBeInTheDocument();
  });
});
