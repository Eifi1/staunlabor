"""Why some cicadas come every 17 years (``cicadas``): the engine's meetings against years counted one by one, the published
formulas, and every figure the page's words state."""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments.periodical_cicadas import (
    CYCLES,
    LINEUP_RIVALS,
    RIVALS,
    Cicadas,
    figures,
    lineup,
)

ALL = [
    Cicadas(n, m, s) for n in range(CYCLES[0], CYCLES[1] + 1) for m in range(RIVALS[0], RIVALS[1] + 1) for s in range(m)
]
PRIMES = {11, 13, 17, 19}

#: Said on the page, from the sources: 1.5 million a (US) acre is 370 a square metre (Dybas and Davis 1962, as Wikipedia has
#: it); the broods XIII (17 years) and XIX (13 years), which came together in 2024, did so last in 1803 and will again in 2245.
PER_ACRE, PER_SQUARE_METRE, ACRE_M2 = 1.5e6, 370, 4046.86
TOGETHER = (1803, 2024, 2245)
#: Another pair, broods IV (17 years) and XXIII (13 years): last and next year, Wikipedia's "Periodical cicadas", the table.
BROOD_IV, BROOD_XXIII = (2015, 2032), (2015, 2028)


def meetings(cicadas: Cicadas, years: int) -> list[int]:
    """The years both come, looked up year by year."""
    n, m, s = cicadas.cycle, cicadas.rival, cicadas.start
    return [y for y in range(years) if y % n == 0 and y >= s and (y - s) % m == 0]


def test_the_figures_are_what_counting_year_by_year_finds() -> None:
    for one in ALL:
        shown = figures(one)
        years = 3 * one.cycle * one.rival
        met = meetings(one, years)
        assert shown.share_percent == pytest.approx(100 * len(met) / (years / one.cycle)), one
        assert shown.first_year == (met[0] if met else None), one
        if met:
            assert {b - a for a, b in pairwise(met)} == {shown.multiple}, one
            assert shown.every == shown.multiple // one.cycle


def test_they_meet_only_if_the_common_divisor_divides_the_start() -> None:
    for one in ALL:
        shown = figures(one)
        assert (shown.share_percent > 0) == (one.start % shown.divisor == 0)
        assert shown.worst_percent == pytest.approx(100 * shown.divisor / one.rival)
        assert shown.multiple * shown.divisor == one.cycle * one.rival


def test_the_average_over_all_starts_does_not_ask_for_the_swarms_cycle() -> None:
    for one in ALL:
        assert figures(one).average_percent == pytest.approx(100 / one.rival)


def test_the_first_meeting_stands_on_the_sheet_of_fourteen_swarms() -> None:
    for one in ALL:
        shown = figures(one)
        if shown.first_year is not None:
            assert shown.first_year < one.cycle * one.rival
            # The rival's longest cycle is 13: the meeting after a start in the year 0 is on the sheet too.
            assert shown.every <= 13


def test_the_page_starts_with_17_against_4() -> None:
    shown = figures(Cicadas())
    assert (shown.divisor, shown.multiple, shown.every, shown.first_year) == (1, 68, 4, 0)
    assert shown.share_percent == shown.worst_percent == shown.average_percent == 25


def test_a_year_less_and_the_rival_is_always_there_or_never() -> None:
    assert [figures(Cicadas(16, 4, s)).share_percent for s in range(4)] == [100, 0, 0, 0]
    assert [figures(Cicadas(17, 4, s)).share_percent for s in range(4)] == [25, 25, 25, 25]


def test_13_and_17_meet_every_221_years_and_other_neighbours_sooner() -> None:
    assert figures(Cicadas(17, 13)).multiple == 13 * 17 == 221
    assert TOGETHER[1] - TOGETHER[0] == TOGETHER[2] - TOGETHER[1] == 221
    # Another pair has other years: both came in 2015.
    assert BROOD_IV[0] == BROOD_XXIII[0] == 2015
    assert (BROOD_IV[1] - BROOD_IV[0], BROOD_XXIII[1] - BROOD_XXIII[0]) == (17, 13)
    assert (2015 - TOGETHER[1]) % 221 != 0
    # "12 and 16 years would meet every 48."
    assert figures(Cicadas(16, 12)).multiple == 48


def test_the_lineup() -> None:
    rows = {row.cycle: row for row in lineup()}
    assert list(rows) == list(range(10, 21))
    assert LINEUP_RIVALS[1] < CYCLES[0]
    for row in rows.values():
        assert row.average_percent == pytest.approx(sum(100 / m for m in range(2, 10)) / 8)
        assert round(row.average_percent, 1) == 22.9
        # Only the primes leave nothing to the start.
        assert (row.worst_percent - row.best_percent < 1e-9) == (row.cycle in PRIMES)
    worst = {n: round(row.worst_percent) for n, row in rows.items()}
    assert max(worst, key=lambda n: rows[n].worst_percent) == 12
    assert (worst[12], round(rows[12].best_percent)) == (65, 4)
    # The chart's axis ends at 70 %.
    assert max(worst.values()) < 70


def test_a_prime_shares_no_divisor_with_any_shorter_cycle() -> None:
    for n in range(CYCLES[0], CYCLES[1] + 1):
        assert all(math.gcd(n, m) == 1 for m in range(2, n)) == (n in PRIMES)
    # Four of eleven cycles from 10 to 20; eight primes up to 20.
    assert sum(all(n % d for d in range(2, n)) for n in range(2, 21)) == 8


def test_the_longer_prime_waits_longer_but_meets_as_often() -> None:
    for m in range(2, 10):
        seen = [figures(Cicadas(n, m)) for n in (13, 17, 19)]
        assert len({one.share_percent for one in seen}) == 1
        assert [one.multiple for one in seen] == [13 * m, 17 * m, 19 * m]


def test_the_swarms_density_in_both_units() -> None:
    assert round(PER_ACRE / ACRE_M2, -1) == PER_SQUARE_METRE


@pytest.mark.parametrize(
    ("cycle", "rival", "start", "says"),
    [
        (9, 4, 0, "the swarm's cycle is 10 to 20"),
        (21, 4, 0, "the swarm's cycle is 10 to 20"),
        (17, 1, 0, "the rival's cycle is 2 to 13"),
        (17, 14, 0, "the rival's cycle is 2 to 13"),
        (17, 4, 4, "within its own first cycle"),
        (17, 4, -1, "within its own first cycle"),
        (17.5, 4, 0, "whole years"),
        (17, math.nan, 0, "whole years"),
        (17, 4, math.inf, "whole years"),
    ],
)
def test_what_is_outside_or_no_whole_year_is_refused(cycle: float, rival: float, start: float, says: str) -> None:
    with pytest.raises(ValueError, match=says):
        Cicadas(cycle, rival, start)  # type: ignore[arg-type]


def test_the_checks_hold(monkeypatch: pytest.MonkeyPatch) -> None:
    from staunlabor.domain.checks import cicadas

    monkeypatch.setattr("staunlabor.domain.checks._registry", lambda: {"cicadas": cicadas.CASES})
    found = results("cicadas")
    assert [r.key for r in found] == ["together", "divides", "neighbour", "shared", "never", "average"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found if r.derived] == ["neighbour", "shared", "average"]
