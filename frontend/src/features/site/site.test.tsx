/**
 * The site's own pages: the frame every page stands in (the header's ways in
 * and its search), the footer every page ends in, the about page with the
 * one line that names the museum as the model, the imprint and the privacy
 * policy on the kit's legal page, and the 404 for every address that is not a
 * page. The legal pages say only what is true of the site: the exhibits without
 * an account, accounts only by invitation and what they keep — no beta notice,
 * no terms.
 */
import { describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { Route, Routes } from "react-router";
import en from "@/shared/i18n/locales/en.json";
import { renderWithProviders } from "@/test/render";
import { AppRoutes } from "@/app/routes";
import { EXHIBITS, isNew } from "@/features/experiments/exhibits";
import { AboutPage } from "./about-page";
import { ANYPLOT_PALETTE_URL, ANYPLOT_URL } from "./credits";
import { ImprintPage, PrivacyPage } from "./legal-pages";
import { ISSUES_URL, OPERATOR, SOURCE_URL } from "./operator";
import { SiteFooter } from "./site-footer";
import { SiteLayout } from "./site-layout";

const S = en.site;
const P = en.legal.privacy;

describe("the frame", () => {
  it("has the name, the menu and the search in its header, and the ways in beside the page", () => {
    renderWithProviders(<SiteLayout />, { initialEntries: ["/chair"] });
    const header = screen.getByRole("banner");
    expect(within(header).getByRole("link", { name: en.app.name })).toHaveAttribute("href", "/");
    expect(within(header).getByRole("button", { name: new RegExp(S.search.trigger) })).toBeInTheDocument();
    expect(within(header).getByRole("button", { name: /open navigation/i })).toBeInTheDocument();
    // Still no strip of exhibits in the header (Marcel, 2026-11-19): the name is its one link.
    expect(within(header).getAllByRole("link")).toHaveLength(1);
    const side = screen.getByRole("complementary", { name: S.nav.label });
    const entry = (label: string) => within(side).getByRole("link", { name: new RegExp(`^${label}`) });
    expect(entry(S.nav.start)).toHaveAttribute("href", "/");
    expect(entry(S.nav.exhibits)).toHaveAttribute("href", "/exhibits");
    expect(entry(S.nav.topics)).toHaveAttribute("href", "/topics");
    expect(entry(S.nav.questions)).toHaveAttribute("href", "/questions");
    expect(entry(S.nav.teaching)).toHaveAttribute("href", "/teaching");
    expect(entry(S.nav.basics)).toHaveAttribute("href", "/basics");
    expect(entry(S.nav.about)).toHaveAttribute("href", "/about");
    expect(entry(en.experiments.random.label)).toHaveAttribute("href", "/random");
    // The exhibits with their count, and an exhibit's page is theirs.
    expect(entry(S.nav.exhibits)).toHaveTextContent(String(EXHIBITS.length));
    expect(entry(S.nav.exhibits)).toHaveAttribute("aria-current");
  });

  it("marks the latest series as new, with its count, and not the list of every exhibit", () => {
    renderWithProviders(<SiteLayout />, { initialEntries: ["/exhibits?new=1"] });
    const side = screen.getByRole("complementary", { name: S.nav.label });
    const fresh = within(side).getByRole("link", { name: new RegExp(`^${S.nav.new}`) });
    expect(fresh).toHaveAttribute("href", "/exhibits?new=1");
    expect(fresh).toHaveTextContent(String(EXHIBITS.filter(isNew).length));
    expect(fresh).toHaveAttribute("aria-current");
    expect(within(side).getByRole("link", { name: new RegExp(`^${S.nav.exhibits}`) })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("marks the topic the list is filtered by, under the topics, and not the list itself", () => {
    renderWithProviders(<SiteLayout />, { initialEntries: ["/exhibits?topic=light"] });
    const side = screen.getByRole("complementary", { name: S.nav.label });
    const light = within(side).getByRole("link", { name: new RegExp(`^${en.experiments.topics.light}`) });
    expect(light).toHaveAttribute("href", "/exhibits?topic=light");
    expect(light).toHaveAttribute("aria-current");
    expect(within(side).getByRole("link", { name: new RegExp(`^${S.nav.exhibits}`) })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("opens the same ways in as a drawer from the header's menu button", async () => {
    renderWithProviders(<SiteLayout />, { initialEntries: ["/chair"] });
    fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: /open navigation/i }));
    const drawer = await screen.findByRole("dialog");
    expect(within(drawer).getByRole("link", { name: new RegExp(`^${S.nav.topics}`) })).toHaveAttribute(
      "href",
      "/topics",
    );
    // A group lists its pages in the drawer, open: a topic is one tap away on a phone.
    expect(within(drawer).getByRole("link", { name: new RegExp(`^${en.experiments.topics.light}`) })).toHaveAttribute(
      "href",
      "/exhibits?topic=light",
    );
    expect(within(drawer).getByRole("link", { name: new RegExp(`^${en.experiments.random.label}`) })).toHaveAttribute(
      "href",
      "/random",
    );
  });

  it("offers a random exhibit first in the empty search, never the one the reader is on", async () => {
    renderWithProviders(<SiteLayout />, { initialEntries: ["/chair"] });
    fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: new RegExp(S.search.trigger) }));
    await screen.findByPlaceholderText(S.search.placeholder);
    const options = await screen.findAllByRole("option");
    expect(options[0]).toHaveTextContent(en.experiments.random.label);
    expect(options[0]).toHaveAttribute("href", "/random?from=chair");
  });

  it("finds an exhibit by its question in the header's search", async () => {
    renderWithProviders(<SiteLayout />, { initialEntries: ["/chair"] });
    fireEvent.click(within(screen.getByRole("banner")).getByRole("button", { name: new RegExp(S.search.trigger) }));
    const field = await screen.findByPlaceholderText(S.search.placeholder);
    fireEvent.change(field, { target: { value: en.experiments.exhibits.smoke.question } });
    // A row of the palette, and a real link to the page.
    const found = await screen.findByRole("option", { name: new RegExp(en.experiments.exhibits.smoke.title) });
    expect(found).toHaveAttribute("href", "/smoke");
  });
});

describe("the footer", () => {
  it("links the site's pages, the code and the issues, and says the licences and the version", () => {
    renderWithProviders(<SiteFooter />);
    const nav = screen.getByRole("navigation", { name: S.footer.label });
    const href = (name: string) => within(nav).getByRole("link", { name }).getAttribute("href");
    expect(href(S.footer.about)).toBe("/about");
    expect(href(S.footer.imprint)).toBe("/impressum");
    expect(href(S.footer.privacy)).toBe("/privacy");
    expect(href(S.footer.source)).toBe(SOURCE_URL);
    expect(href(S.footer.issues)).toBe(ISSUES_URL);
    expect(screen.getByText(new RegExp(S.footer.licence.slice(0, 20)))).toHaveTextContent(__APP_VERSION__);
  });
});

describe("the about page", () => {
  it("names the museum as the model and says the site is not affiliated with it", () => {
    renderWithProviders(<AboutPage />);
    expect(screen.getByRole("heading", { level: 1, name: S.about.title })).toBeInTheDocument();
    expect(screen.getByText(S.about.model)).toBeInTheDocument();
    expect(S.about.model).toMatch(/inspired by/);
    expect(S.about.model).toMatch(/not affiliated/);
  });

  it("says the exhibits need no account, and accounts come by invitation", () => {
    renderWithProviders(<AboutPage />);
    expect(screen.getByText(S.about.accounts)).toBeInTheDocument();
    expect(S.about.accounts).toMatch(/^The exhibits need no account\..*only by invitation/);
  });

  it("sends feedback to the repository's issues", () => {
    renderWithProviders(<AboutPage />);
    expect(screen.getByRole("link", { name: S.about.issues })).toHaveAttribute("href", ISSUES_URL);
    expect(screen.getByRole("link", { name: S.about.source })).toHaveAttribute("href", SOURCE_URL);
  });
});

describe("the imprint", () => {
  it("names the operator and the site's address", async () => {
    renderWithProviders(<ImprintPage />);
    expect(await screen.findByText(new RegExp(`^${OPERATOR.name}`))).toHaveTextContent(OPERATOR.city);
    expect(screen.getByText(new RegExp(OPERATOR.email))).toBeInTheDocument();
  });

  it("credits anyplot.ai for the palette the charts and drawings are coloured from", async () => {
    renderWithProviders(<ImprintPage />);
    expect(await screen.findByRole("heading", { name: en.legal.impressum.credits.title })).toBeInTheDocument();
    // Two links that count for anyplot.ai: no nofollow, and the referrer kept.
    const palette = screen.getByRole("link", { name: /^Imprint/ });
    const site = screen.getByRole("link", { name: /^anyplot\.ai/ });
    expect(palette).toHaveAttribute("href", ANYPLOT_PALETTE_URL);
    expect(site).toHaveAttribute("href", ANYPLOT_URL);
    for (const link of [palette, site]) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")).toBe("noopener");
    }
    expect(document.getElementById("credits")).toHaveTextContent(/anyplot\.ai against deuteranopia/);
  });

  it("disclaims as a private, non-commercial project, not as a beta", async () => {
    renderWithProviders(<ImprintPage />);
    expect(await screen.findByText(en.legal.impressum.disclaimer.body)).toBeInTheDocument();
  });

  it("has no beta notice and no link to terms the site does not have", async () => {
    renderWithProviders(<ImprintPage />);
    await screen.findAllByText(new RegExp(OPERATOR.name));
    expect(screen.queryByText(/beta/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /terms/i })).not.toBeInTheDocument();
  });
});

describe("the privacy policy", () => {
  it("lists exactly what the browser keeps, and the site's own closing line", async () => {
    renderWithProviders(<PrivacyPage />);
    for (const entry of Object.values(P.browser.entries)) {
      expect(await screen.findByText(entry)).toBeInTheDocument();
    }
    expect(screen.getByText(P.browser.tail)).toBeInTheDocument();
  });

  it("says what the site processes, who hosts it, how long it is kept, and how an account is taken away", async () => {
    renderWithProviders(<PrivacyPage />);
    for (const key of ["data", "third_parties", "transfers", "retention"] as const) {
      // The kit numbers a page's sections: "2. What data we process".
      expect(await screen.findByRole("heading", { name: new RegExp(`${P[key].title}$`) })).toBeInTheDocument();
    }
    expect(screen.getByText(P.legal_basis.site)).toBeInTheDocument();
    expect(screen.getByText(P.rights.site)).toBeInTheDocument();
  });

  // The accounts (plan, second stage): what the policy must say about them, each a promise
  // the backend keeps — the exhibits without one, the sealed second factor, the mail's
  // processor, the 30 days the daily call prunes after, the erasure that anonymises
  // feedback and removes its files (accounts.py, feedback.py).
  it("says the exhibits need no account and what an account keeps, for how long", () => {
    expect(P.data.body).toMatch(/^The exhibits need no account\./);
    expect(P.data.body).toMatch(/only by invitation/);
    expect(P.data.body).toMatch(/two-factor sign-in.*encrypted.*not in the database/);
    expect(P.third_parties.body).toMatch(/Resend/);
    expect(P.transfers.body).toMatch(/Resend/);
    expect(P.retention.body).toMatch(/deleted 30 days after they ended/);
    expect(P.retention.body).toMatch(/anonymised.*files only you attached are deleted/);
    // The daily call erases 30 days after the request (DeletionMode.AFTER_DAYS), and the
    // shared instance's backups keep a copy for seven days (server-kit's BACKUP_RETENTION_DAYS).
    expect(P.retention.body).toMatch(/30 days after the request it is deleted for good, automatically/);
    expect(P.retention.body).toMatch(/Backups of the database still hold the deleted data for up to 7 days/);
    expect(P.data.body).not.toMatch(/no accounts|no database/);
  });

  it("names the account's session in the kit's words, and no report waiting to be sent", async () => {
    renderWithProviders(<PrivacyPage />);
    await screen.findByText(P.browser.tail);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(/sign(ing)? out/i);
    expect(text).not.toMatch(/waiting to be sent/i);
    expect(screen.queryByText(/beta/i)).not.toBeInTheDocument();
  });
});

describe("the routes", () => {
  // `EXHIBITS` names each exhibit's path, and the link pages, the overview and
  // the daily pick all follow it; the routes are written apart from it, and a
  // path without its route would ship a 404 behind a share card.
  it.each(EXHIBITS.map((entry) => [entry.path, entry.exhibit] as const))(
    "opens %s on its exhibit's page",
    async (path, exhibit) => {
      renderWithProviders(
        <Routes>
          <Route path="*" element={<AppRoutes />} />
        </Routes>,
        { initialEntries: [path] },
      );
      expect(
        await screen.findByRole("heading", { level: 1, name: en.experiments.exhibits[exhibit].title }),
      ).toBeInTheDocument();
    },
  );

  it("goes on from /random to an exhibit's page, never to the one it came from", async () => {
    renderWithProviders(
      <Routes>
        <Route path="*" element={<AppRoutes />} />
      </Routes>,
      { initialEntries: ["/random?from=chair&topic=perception"] },
    );
    // One of perception's exhibits, any but the chair.
    const others = EXHIBITS.filter((entry) => entry.topics.includes("perception") && entry.exhibit !== "chair").map(
      (entry) => en.experiments.exhibits[entry.exhibit].title,
    );
    const heading = await screen.findByRole("heading", { level: 1 }, { timeout: 5000 });
    expect(others).toContain(heading.textContent);
  });

  it("answers an address that is no page with the 404, inside the site's frame", async () => {
    renderWithProviders(
      <Routes>
        <Route path="*" element={<AppRoutes />} />
      </Routes>,
      { initialEntries: ["/no-such-exhibit"] },
    );
    expect(await screen.findByRole("link", { name: en.app.name })).toHaveAttribute("href", "/");
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: S.footer.label })).toBeInTheDocument();
  });
});
