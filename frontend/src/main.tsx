import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router";
import { QueryClientProvider } from "@tanstack/react-query";
import { applyPersistedTheme, ErrorBoundary, Toaster } from "@eifi1/ui-kit";
import { initI18n, useKitLabels, useLocale } from "@/shared/i18n/index";
import { STORAGE } from "@/shared/lib/storage-keys";
import { queryClient } from "@/shared/state/query-client";
import { useApplyTheme, useTheme } from "@/shared/state/theme-store";
import { AccountsProvider } from "@eifi1/ui-kit/accounts";
import { accounts } from "@/shared/api/accounts";
import { AppRoutes } from "@/app/routes";
import { KitProviders } from "@/app/kit-providers";
import { useEndsSkeleton } from "@/app/page-start";
import "./app.css";

// Before the first paint, so a dark-mode reader never sees a white flash.
applyPersistedTheme(STORAGE.theme);

function Root() {
  useApplyTheme();
  useEndsSkeleton();
  const mode = useTheme((s) => s.mode);
  const labels = useKitLabels();
  const locale = useLocale();
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AccountsProvider client={accounts}>
          <KitProviders labels={labels} locale={locale} appName="Staunlabor">
            <ErrorBoundary placement="app" appVersion={__APP_VERSION__}>
              <AppRoutes />
            </ErrorBoundary>
          </KitProviders>
        </AccountsProvider>
        <Toaster theme={mode} closeButton />
      </QueryClientProvider>
    </BrowserRouter>
  );
}

/** A search engine's crawler reads the site in Swiss German, the language
 *  every address stands for: it asks for no language of its own, and the
 *  browser it renders with says "en-US", so Google would read the English
 *  words under the German titles the pages are sent with (`link-pages.ts`).
 *  Every visitor without a language of their own gets the same: the fallback.
 *  A reader still gets their own (Marcel, 2026-12-15). */
const CRAWLER = /bot\b|crawler|spider|Google-InspectionTool/i;

void initI18n(CRAWLER.test(navigator.userAgent) ? { language: "de-CH" } : undefined).then(() => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <Root />
    </React.StrictMode>,
  );
});
