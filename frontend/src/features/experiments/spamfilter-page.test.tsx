/**
 * The page on spam against a mocked engine whose answer is the real engine's (`src/test/experiments.ts`): the drawings, every
 * equation explained; the first mail at home and at the bank; words taken away and all of them; the limit; the filter of the
 * other mailbox; a check case's "Set it up"; the preview.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { E, legends, mockExperiments } from "@/test/experiments";
import { renderWithProviders } from "@/test/render";
import { SpamfilterPage, SpamfilterPreview } from "./spamfilter-page";
import { WORDS } from "./simulate/spamfilter";

const X = E.spamfilter;
const S = X.play.status;
const fill = (line: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{{${key}}}`, value), line);
const drawing = () => screen.findByRole("img", { name: X.view_balance });
/** The page's own line among the status regions (the stat tiles have empty ones), its hard spaces kept. */
const says = (line: string) =>
  waitFor(() => expect(screen.getAllByRole("status").map((element) => element.textContent)).toContain(line));
const choose = (option: string) => act(() => fireEvent.click(screen.getByRole("radio", { name: option })));
const tick = (word: keyof typeof X.words) =>
  act(() => fireEvent.click(screen.getByRole("checkbox", { name: X.words[word] })));

beforeEach(() => mockExperiments());
afterEach(() => vi.restoreAllMocks());

describe("spam or not", () => {
  it("sorts out the first mail, every equation explained", async () => {
    renderWithProviders(<SpamfilterPage />);
    await drawing();
    expect(screen.getByRole("img", { name: X.view_all })).toBeInTheDocument();
    // Three in the model, one in the trick, six check cases.
    expect(legends()).toHaveLength(10);
    await says(fill(S.spam, { chance: "95.0", limit: "90" }));
  });

  it("lets the same mail through at the bank, and sorts it out there with the other mailbox's filter", async () => {
    renderWithProviders(<SpamfilterPage />);
    await drawing();
    choose(X.play.mailbox_bank);
    await says(fill(S.good, { chance: "66.3", limit: "90" }));
    choose(X.play.learned_other);
    await says(fill(S.spam, { chance: "95.0", limit: "90" }));
  });

  it("follows the words and the limit", async () => {
    renderWithProviders(<SpamfilterPage />);
    await drawing();
    act(() => fireEvent.click(screen.getByRole("radio", { name: /^99/ })));
    await says(fill(S.good, { chance: "95.0", limit: "99" }));
    // Click, now, account and regards taken away: nothing left to go by.
    for (const word of ["click", "now", "account", "regards"] as const) tick(word);
    await says(S.nothing);
    // The five words of spam alone: so near to certain that a second decimal is needed.
    for (const word of WORDS.slice(0, 5)) tick(word);
    await says(fill(S.spam, { chance: "99.99", limit: "99" }));
  });

  it("sets up the word never seen in good mail, and offers no button where nothing is to be set", async () => {
    renderWithProviders(<SpamfilterPage />);
    await drawing();
    const buttons = await screen.findAllByRole("button", { name: E.checks.set_up });
    // Six cases, Graham's two without a setting.
    expect(buttons).toHaveLength(4);
    act(() => fireEvent.click(buttons[0]));
    await says(fill(S.spam, { chance: "97.6", limit: "90" }));
    expect(screen.getByRole("checkbox", { name: X.words.prize })).toBeChecked();
  });

  it("previews a mail on the balance, no controls", async () => {
    renderWithProviders(<SpamfilterPreview paused />);
    expect(await drawing()).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });
});
