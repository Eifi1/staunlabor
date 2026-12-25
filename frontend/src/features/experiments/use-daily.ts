import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/endpoints";
import { dayIn, reckonedDaily, type Daily, type DailyPick } from "./daily";
import { EXHIBITS, type Exhibit } from "./exhibits";

/** How long the front page waits for the server before it reckons the day
 *  itself: longer than a warm answer takes, shorter than a reader's patience
 *  with an empty stage. */
const PATIENCE_MS = 1500;

/** Whether this build has a page for every exhibit of the answer: a tab left
 *  open over a deploy may be told of one it does not know. */
function known(answer: Daily): boolean {
  return [answer.today, ...answer.past].every((pick) => EXHIBITS.some((entry) => entry.exhibit === pick.exhibit));
}

/**
 * The experiment of the day and the last days', from the server; reckoned here
 * (`daily.ts`) when it fails or takes longer than {@link PATIENCE_MS}. `null`
 * until one of the two is there. What was shown first stays while the page is
 * open: a late answer does not change the stage under the reader, nor does
 * midnight.
 */
export function useDaily(): Daily | null {
  const query = useQuery({
    queryKey: queryKeys.experimentsDaily,
    queryFn: async () => (await api.get<Daily>("/experiments/daily")).data,
    staleTime: 60_000,
    retry: false,
  });
  const [late, setLate] = useState(false);
  const [shown, setShown] = useState<Daily | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, []);
  if (shown) return shown;
  const answered = query.data && known(query.data) ? query.data : null;
  const settled = answered ?? (query.isError || query.data || late ? reckonedDaily(dayIn()) : null);
  if (settled) setShown(settled);
  return settled;
}

/** A day an admin sees, and whether an admin chose its exhibit. */
export interface PlannedDay extends DailyPick {
  chosen: boolean;
}

interface Plan {
  days: PlannedDay[];
}

/** Today and the two weeks after it, an admin's alone. */
export function useDailyPlan() {
  return useQuery({
    queryKey: queryKeys.adminDaily,
    queryFn: async () => (await api.get<Plan>("/admin/experiments/daily")).data,
  });
}

/** An admin's choice for a day to come; the plan is what the server answers. */
export function useDailyChoice() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ day, exhibit }: { day: string; exhibit: Exhibit }) =>
      (await api.put<Plan>(`/admin/experiments/daily/${day}`, { exhibit })).data,
    onSuccess: (plan) => client.setQueryData(queryKeys.adminDaily, plan),
  });
}
