/**
 * The account layer's pages for the admin and the reviewers: the feedback inbox the planned
 * exhibits are filed in, the admin page on the kit's sections, and the translation review over
 * the catalogues the site ships. The kit tests its parts; these hold the site's wiring — which
 * routes, which roles, which areas.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes, useLocation } from "react-router";
import en from "@/shared/i18n/locales/en.json";
import { renderSignedIn } from "@/test/accounts";
import { mockApi } from "@eifi1/ui-kit/testing";
import { api } from "@/shared/api/client";
import { AdminPage } from "./admin-page";
import { DailySection } from "./daily-section";
import { FeedbackInboxPage, MyFeedbackPage } from "./feedback-pages";
import { TranslationsPage } from "./translations-page";

const admin = { id: 1, email: "kontakt@staunlabor.app", first_name: "Staunlabor", last_name: "Planung", role: "ADMIN" };
const member = { id: 7, email: "ben@example.com", first_name: "Ben", last_name: "Example", role: "MEMBER" };

const idea = (id: number, title: string) => ({
  id,
  user_id: 1,
  user_email: admin.email,
  title,
  body: "Ein Exponat, das sich als Simulation eignet.",
  category: "IDEA",
  status: "OPEN",
  context: { route: "/", plan: "exhibits" },
  screenshot_url: null,
  attachment_urls: [],
  outcome: null,
  resolved_at: null,
  created_at: "2026-11-14T09:00:00Z",
  updated_at: "2026-11-14T09:00:00Z",
  replies: [],
});

function Where() {
  const { pathname, search } = useLocation();
  return <output data-testid="where">{`${pathname}${search}`}</output>;
}

// The admin page asks the site's own client for the days' exhibits, not the kit's.
beforeEach(() => mockApi(api, { "GET /admin/experiments/daily": { days: [] } }));
afterEach(() => localStorage.clear());

describe("the feedback inbox", () => {
  it("shows the admin the ideas filed for the exhibits still to come", async () => {
    renderSignedIn(<FeedbackInboxPage />, {
      user: admin,
      routes: { "get /feedback": [idea(2, "Pendelwelle"), idea(3, "Doppelkegel")] },
    });
    expect((await screen.findAllByText("Pendelwelle")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Doppelkegel").length).toBeGreaterThan(0);
  });

  it("says under its title that feedback is sent under CC BY 4.0", async () => {
    renderSignedIn(<MyFeedbackPage />, { user: member, routes: { "get /feedback/my": [] } });
    expect(await screen.findByText(en.account.contributions.feedback)).toBeInTheDocument();
    expect(en.account.contributions.feedback).toMatch(/CC BY 4\.0/);
  });

  it("sends a member to their own reports", async () => {
    renderSignedIn(
      <Routes>
        <Route path="/feedback" element={<FeedbackInboxPage />} />
        <Route path="/my-feedback" element={<Where />} />
      </Routes>,
      { user: member, initialEntries: ["/feedback?row=2"] },
    );
    expect(await screen.findByTestId("where")).toHaveTextContent("/my-feedback?row=2");
  });

  it("lists a member's own reports on their page", async () => {
    renderSignedIn(<MyFeedbackPage />, { user: member, routes: { "get /feedback/my": [idea(4, "Wirbel")] } });
    expect((await screen.findAllByText("Wirbel")).length).toBeGreaterThan(0);
  });
});

describe("the admin page", () => {
  it("heads the kit's sections with the site's word, the counts first", async () => {
    renderSignedIn(<AdminPage />, {
      user: admin,
      routes: {
        "get /admin/attention": {
          feedback_waiting: 19,
          deletion_requests: 0,
          invitations_pending: 0,
          users_total: 1,
          users_new_7d: 1,
          extra: {},
        },
        "get /admin/users": {
          users: [
            {
              ...admin,
              is_active: true,
              email_verified: true,
              translation_review_locales: [],
              translation_review_areas: null,
            },
          ],
          total: 1,
          mail_backend: "console",
          summary: { active_admins: 1 },
          levels: {},
        },
        "get /admin/invitations": [],
        "get /admin/actions": { actions: [], total: 0 },
        "get /admin/mail": { mail_backend: "console" },
      },
    });
    expect(screen.getByRole("heading", { level: 1, name: en.account.admin })).toBeInTheDocument();
    // The ideas waiting, as the overview's "To triage" tile.
    expect(await screen.findByText("19")).toBeInTheDocument();
  });
});

describe("the experiment of the day", () => {
  const days = [
    { day: "2027-04-07", exhibit: "cradle", chosen: false },
    { day: "2027-04-08", exhibit: "sky", chosen: false },
    { day: "2027-04-09", exhibit: "arch", chosen: true },
  ];
  const title = (exhibit: "cradle" | "sky" | "arch" | "sphere") => en.experiments.exhibits[exhibit].title;

  it("shows today and the days decided, and lets the days to come be changed, not today", async () => {
    mockApi(api, { "GET /admin/experiments/daily": { days } });
    renderSignedIn(<DailySection />, { user: admin });
    expect(await screen.findByText(title("cradle"))).toBeInTheDocument();
    expect(screen.getAllByRole("combobox").map((field) => (field as HTMLInputElement).value)).toEqual([
      title("sky"),
      title("arch"),
    ]);
    expect(screen.getByText(en.account.daily.chosen)).toBeInTheDocument();
  });

  it("saves the exhibit taken from the list, and shows the plan the server answers", async () => {
    const put = vi.fn();
    mockApi(api, {
      "GET /admin/experiments/daily": { days },
      "PUT /admin/experiments/daily/2027-04-08": (body: unknown) => {
        put(body);
        return { days: [days[0], { day: "2027-04-08", exhibit: "sphere", chosen: true }, days[2]] };
      },
    });
    renderSignedIn(<DailySection />, { user: admin });
    const [field] = await screen.findAllByRole("combobox");
    await userEvent.clear(field);
    await userEvent.type(field, title("sphere"));
    await userEvent.click(await screen.findByRole("option", { name: new RegExp(`^${title("sphere")}`) }));
    await waitFor(() => expect(screen.getAllByText(en.account.daily.chosen)).toHaveLength(2));
    expect(put).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("combobox")[0]).toHaveValue(title("sphere"));
  });

  it("puts the planned exhibit back when nothing was taken", async () => {
    mockApi(api, { "GET /admin/experiments/daily": { days } });
    renderSignedIn(<DailySection />, { user: admin });
    const [field] = await screen.findAllByRole("combobox");
    await userEvent.clear(field);
    await userEvent.type(field, "zzz");
    await userEvent.tab();
    expect(screen.getAllByRole("combobox")[0]).toHaveValue(title("sky"));
  });
});

describe("the roster", () => {
  it("offers to reset another account's two-factor sign-in, and only where it is on", async () => {
    const row = (user: Record<string, unknown>, totp: boolean) => ({
      ...user,
      is_active: true,
      email_verified: true,
      totp_enabled: totp,
      translation_review_locales: [],
      translation_review_areas: null,
    });
    const user = userEvent.setup();
    renderSignedIn(<AdminPage />, {
      user: admin,
      routes: {
        "get /admin/attention": {
          feedback_waiting: 0,
          deletion_requests: 0,
          invitations_pending: 0,
          users_total: 3,
          users_new_7d: 2,
          extra: {},
        },
        "get /admin/users": {
          users: [
            row(admin, true),
            row(member, true),
            row({ ...member, id: 8, email: "cy@example.com", first_name: "Cy" }, false),
          ],
          total: 3,
          mail_backend: "console",
          summary: { active_admins: 1 },
          levels: { two_factor_reset: "acknowledge" },
        },
        "get /admin/invitations": [],
        "get /admin/actions": { actions: [], total: 0 },
        "get /admin/mail": { mail_backend: "console" },
      },
    });
    const reset = { name: "Reset two-factor sign-in" };
    await screen.findByRole("button", { name: /Actions for Ben Example/ });
    expect(screen.queryByRole("button", reset)).not.toBeInTheDocument();
    // Off for Cy, and never the admin's own: they switch it off in their settings.
    for (const name of [/Actions for Cy Example/, /Actions for Staunlabor Planung/]) {
      await user.click(screen.getByRole("button", { name }));
      expect(screen.queryByRole("button", reset)).not.toBeInTheDocument();
      await user.keyboard("{Escape}");
    }
    await user.click(screen.getByRole("button", { name: /Actions for Ben Example/ }));
    expect(await screen.findByRole("button", reset)).toBeInTheDocument();
  });
});

describe("the translation review", () => {
  it("reads the site's own catalogue against German, in the languages the server grants", async () => {
    renderSignedIn(<TranslationsPage />, {
      user: admin,
      routes: { "get /translations/reviews": { locales: ["fr"], areas: null, reviews: [] } },
      initialEntries: ["/translations?q=account.admin"],
    });
    // The review reads two languages whole, a file per exhibit: 1290 imports, some
    // seconds alone and longer beside the rest of the suite (2026-12-25).
    expect(await screen.findByText("Administration", {}, { timeout: 60_000 })).toBeInTheDocument();
    expect(screen.getByText("Verwaltung")).toBeInTheDocument();
    // Under the kit's lead, the site's sentence: a suggestion is sent under CC BY 4.0.
    const escaped = en.account.contributions.translations.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    expect(screen.getByText(new RegExp(escaped))).toBeInTheDocument();
  }, 90_000);
});
