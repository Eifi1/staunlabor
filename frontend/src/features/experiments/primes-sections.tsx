/**
 * The text below the play on the sieve of primes: `PrimesModel`,
 * `PrimesComputed`, `PrimesTrick`.
 *
 * Apart from `primes-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `primes-views.tsx` the
 * drawings. The table's numbers are the port's (`simulate/primes.ts`), but for
 * the published count up to a billion.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { TilesView } from "./primes-views";
import { countPrimes, logIntegral, simpleEstimate } from "./simulate/primes";

const useWords = (part: string) => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.primes.${part}.${key}`);
};

/** The table's rows, as powers of ten: a million is as far as the page counts for itself. */
const POWERS = [2, 3, 4, 5, 6, 9] as const;

/** How many primes there are, one in how many that is, and the two estimates. */
function ThinTable() {
  const b = useWords("table");
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const rows = useMemo(() => POWERS.map((power) => ({ power, x: 10 ** power, count: countPrimes(10 ** power) })), []);
  return (
    <figure className="space-y-1">
      <div className="overflow-x-auto">
        <table className="mx-auto text-right font-mono text-micro sm:text-sm">
          <thead>
            <tr>
              <th className="pr-3 font-normal">{b("x")}</th>
              <th className="pr-3 font-normal">{b("count")}</th>
              <th className="pr-3 font-normal">{b("every")}</th>
              <th className="pr-3 font-normal">x / ln x</th>
              <th className="font-normal">li(x)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ power, x, count }) => (
              <tr key={x}>
                <td className="pr-3">
                  10<sup>{power}</sup>
                </td>
                <td className="pr-3">{n(count)}</td>
                <td className="pr-3">{n(x / count, 1)}</td>
                <td className="pr-3">{n(simpleEstimate(x))}</td>
                <td>{n(logIntegral(x))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <figcaption className="text-center text-caption text-muted">{b("caption")}</figcaption>
    </figure>
  );
}

/** When the sieve is done, and where the primes stand with six a row. */
function SieveEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`n = a\,b, \quad a \le b \quad\Rightarrow\quad a^2 \le n \le N`}
        reads={m("root")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "a, b", meaning: s("ab") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{m("root_numbers")}</p>
      <Equation
        tex={String.raw`p = 6m - 1 \quad\text{/}\quad p = 6m + 1`}
        reads={m("six")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("twins")}</p>
    </>
  );
}

export function PrimesModel() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <p>{m("intro")}</p>
      <SieveEquations />
      <Equation
        tex={String.raw`q = p_1\,p_2 \cdots p_n + 1, \qquad q \bmod p_i = 1`}
        reads={m("product")}
        symbols={[
          { tex: "p_i", meaning: s("pi") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\bmod`, meaning: s("mod") },
        ]}
      />
      <p>{m("mullin")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \pi(x) \approx \operatorname{li}(x) = \int_0^x \frac{\mathrm{d}t}{\ln t} \\ \pi(x) \approx \frac{x}{\ln x} \end{gathered}`}
        reads={m("density")}
        symbols={[
          { tex: String.raw`\pi(x)`, meaning: s("count") },
          { tex: String.raw`\ln`, meaning: s("ln") },
          { tex: String.raw`\operatorname{li}(x)`, meaning: s("li") },
        ]}
      />
      <ThinTable />
      <p>{m("thin")}</p>
    </>
  );
}

export function PrimesComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`V_k = \{\,2k,\ 3k,\ 4k,\ \dots\,\} \cap \{\,1, \dots, N\,\}`}
        reads={c("multiples")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: "V_k", meaning: s("V") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <p>{c("sure")}</p>
      <Equation
        tex={String.raw`\operatorname{li}(x) = \gamma + \ln \ln x + \sum_{j \ge 1} \frac{(\ln x)^j}{j \cdot j!}`}
        reads={c("series")}
        symbols={[
          { tex: String.raw`\operatorname{li}(x)`, meaning: s("li") },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{c("factors")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick: why every list of primes lacks one. */
export function PrimesTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("list")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TilesView />
        <figcaption className="text-center text-caption text-muted">{w("tiles_caption")}</figcaption>
      </figure>
      <p>{w("so")}</p>
      <p>{w("not_always")}</p>
      <p>{w("euclid")}</p>
    </>
  );
}
