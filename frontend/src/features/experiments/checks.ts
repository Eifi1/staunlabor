import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/endpoints";
import type { Exhibit } from "./exhibits";

/**
 * Which exhibits' checks an admin has gone through, on the code now deployed:
 * the server's answer (`staunlabor/exhibit_checks.py`), and an admin's verdict.
 * The cases themselves are each page's own (`checks/<exhibit>.ts`): their runs
 * take seconds, so they are computed once into files (`scripts/write-checks.py`,
 * held to the engine by `test_checks_file.py`).
 */

export interface ChecksAnswer {
  with_cases: string[];
  checked: { exhibit: string; checked_on: string }[];
}

/** Which exhibits an admin has checked. A page that cannot reach the server
 *  says "not yet checked": the safe answer. */
export function useChecks() {
  return useQuery({
    queryKey: queryKeys.experimentsChecks,
    queryFn: async () => (await api.get<ChecksAnswer>("/experiments/checks")).data,
    staleTime: 60_000,
    retry: false,
  });
}

/** The day `exhibit` was checked, `YYYY-MM-DD`, or null. */
export function checkedOn(answer: ChecksAnswer | undefined, exhibit: Exhibit): string | null {
  return answer?.checked.find((c) => c.exhibit === exhibit)?.checked_on ?? null;
}

/** An admin's verdict, given or taken back; the list is what the server answers. */
export function useCheckVerdict(exhibit: Exhibit) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (checked: boolean) => {
      const path = `/admin/experiments/checks/${exhibit}`;
      const answer = checked ? await api.put<ChecksAnswer>(path) : await api.delete<ChecksAnswer>(path);
      return answer.data;
    },
    onSuccess: (answer) => client.setQueryData(queryKeys.experimentsChecks, answer),
  });
}
