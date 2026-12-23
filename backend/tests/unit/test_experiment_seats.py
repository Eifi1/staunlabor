"""There are no half seats: the three rules against the sources' tables, against rounding
by a divisor and against the way Swiss law words D'Hondt; what can and cannot go wrong with
each; the paradox of 1880 and the cantons of 2023 against the ordinance; whom a rule
favours; the refusals; the checks and the figures the page's words name."""

from __future__ import annotations

from fractions import Fraction
from random import Random
from statistics import stdev

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import seat_apportionment as s

START = s.Task()
#: The federal ordinance of 1 September 2021, article 1, the cantons of one seat left out.
ORDINANCE = {
    **{"ZH": 36, "BE": 24, "LU": 9, "SZ": 4, "ZG": 3, "FR": 7, "SO": 6, "BS": 4, "BL": 7, "SH": 2},
    **{"SG": 12, "GR": 5, "AG": 16, "TG": 6, "TI": 8, "VD": 19, "VS": 8, "NE": 4, "GE": 12, "JU": 2},
}


def _elections(count: int, lists: int = 4) -> list[tuple[int, ...]]:
    draw = Random(90)
    return [tuple(draw.randrange(1, 101) * 10 for _ in range(lists)) for _ in range(count)]


def _by_code(places: tuple[s.Place, ...]) -> dict[str, s.Place]:
    return {place.code: place for place in places}


# ── the three rules ──────────────────────────────────────────────────────────


def test_the_sources_example_goes_three_ways() -> None:
    votes = (100_000, 80_000, 30_000, 20_000)
    assert s.apportion("dhondt", votes, 8).seats == (4, 3, 1, 0)
    assert s.apportion("sainte", votes, 8).seats == (3, 3, 1, 1)
    # Wikipedia, "Largest remainder method": 11 seats for six parties.
    six = (47_000, 16_000, 15_800, 12_000, 6_100, 3_100)
    assert s.apportion("remainder", six, 11).seats == (5, 2, 2, 1, 1, 0)


@pytest.mark.parametrize(("method", "up"), [("dhondt", Fraction(1)), ("sainte", Fraction(1, 2))])
def test_a_quotient_rule_is_rounding_by_one_divisor(method: str, up: Fraction) -> None:
    for votes in _elections(200):
        shared = s.apportion(method, votes, 23)
        if shared.lots:
            continue
        # The last seat's quotient serves as the divisor: down for D'Hondt, to the nearest for Sainte-Laguë.
        divisor = min(Fraction(v) / (n - 1 + up) for v, n in zip(votes, shared.seats, strict=True) if n)
        assert shared.seats == tuple((v / divisor + 1 - up) // 1 for v in votes)


def test_dhondt_gives_the_seats_of_the_swiss_acts_way_after_hagenbach_bischoff() -> None:
    for votes in _elections(300):
        if s.apportion("dhondt", votes, 25).lots:
            continue
        size = sum(votes) // 26 + 1
        has = [v // size for v in votes]
        while sum(has) < 25:
            best = max(range(4), key=lambda k: Fraction(votes[k], has[k] + 1))
            has[best] += 1
        assert s.apportion("dhondt", votes, 25).seats == tuple(has)


def test_every_council_is_full_and_equal_lists_are_told() -> None:
    for method in s.METHODS:
        for votes in [*_elections(40), (10, 0, 0, 0), START.votes]:
            assert [sum(size.seats) for size in s.sizes(method, votes)] == list(range(1, 61))
        lots = [size.lots for size in s.sizes(method, (250, 250, 250, 250))]
        assert lots == [bool(seats % 4) for seats in range(1, 61)]
        assert s.apportion(method, (0, 5, 5, 0), 1) == s.Shared((0, 1, 0, 0), lots=True)
        assert s.apportion(method, (600, 600, 200, 0), 7) == s.Shared((3, 3, 1, 0), lots=False)


# ── what can go wrong ────────────────────────────────────────────────────────


def test_only_the_largest_remainder_takes_a_seat_back_and_only_it_keeps_the_rounding() -> None:
    lost = dict.fromkeys(s.METHODS, 0)
    off = {method: [] for method in s.METHODS}
    for votes in [START.votes, *_elections(150)]:
        for method in s.METHODS:
            for size in s.sizes(method, votes):
                # One list at a time: the page's status names one.
                assert len(size.losers) <= 1
                lost[method] += len(size.losers)
                off[method] += size.outside
    assert lost["remainder"] > 100 and lost["dhondt"] == lost["sainte"] == 0
    assert set(off["remainder"]) == {0}
    # Balinski and Young, proposition 6.4: D'Hondt never gives less than the share rounded down.
    assert set(off["dhondt"]) == {0, 1}


def test_the_pages_start_is_the_pages() -> None:
    assert s.Task((780, 410, 190, 120), 20, "remainder") == START and sum(START.votes) == 1500
    before, after = (s.apportion("remainder", START.votes, seats).seats for seats in (20, 21))
    assert (before, after) == ((10, 5, 3, 2), (11, 6, 2, 2))
    assert s.shares(START.votes, 20) == pytest.approx((10.4, 5.4667, 2.5333, 1.6), abs=1e-4)
    assert s.shares(START.votes, 21) == pytest.approx((10.92, 5.74, 2.66, 1.68))
    assert s.apportion("dhondt", START.votes, 21).seats == (12, 6, 2, 1)
    assert s.apportion("sainte", START.votes, 21).seats == (10, 6, 3, 2)
    found = {m: s.sizes(m, START.votes) for m in s.METHODS}
    losses = {m: [k + 1 for k, size in enumerate(all_) if size.losers] for m, all_ in found.items()}
    outside = {m: [k + 1 for k, size in enumerate(all_) if any(size.outside)] for m, all_ in found.items()}
    assert losses == {"remainder": [21, 28, 32, 57], "dhondt": [], "sainte": []}
    assert outside == {"remainder": [], "dhondt": [19, 21, 23, 34, 44, 48, 59], "sainte": []}


def test_every_share_grows_by_the_same_part_so_the_larger_grows_by_more() -> None:
    before, after = s.shares(START.votes, 20), s.shares(START.votes, 21)
    assert [b / a for a, b in zip(before, after, strict=True)] == pytest.approx([1.05] * 4)
    grown = [b - a for a, b in zip(before, after, strict=True)]
    assert grown == sorted(grown, reverse=True)


# ── two real tables ──────────────────────────────────────────────────────────


def test_alabama_has_eight_seats_of_299_and_seven_of_300() -> None:
    assert len(s.STATES) == 38 and sum(s.STATES.values()) == 49_371_340
    fewer, more = _by_code(s.states(299)), _by_code(s.states(300))
    seats = {code: (fewer[code].seats, more[code].seats) for code in s.STATES}
    assert {code: pair for code, pair in seats.items() if pair[0] != pair[1]} == {
        "AL": (8, 7),
        "TX": (9, 10),
        "IL": (18, 19),
    }
    assert [round(places[c].share, 3) for c in ("AL", "TX", "IL") for places in (fewer, more)] == [
        *(7.646, 7.671),
        *(9.640, 9.672),
        *(18.640, 18.702),
    ]
    for places in (fewer, more):
        assert [code for code, place in places.items() if place.given] == ["DE", "NV"]
    # Sainte-Laguë leaves Alabama its eighth.
    votes = tuple(s.STATES.values())
    alabama = list(s.STATES).index("AL")
    assert s.apportion("sainte", votes, 300).seats[alabama] == 8 and not s.losers("sainte", votes, 300)


def test_the_cantons_have_the_ordinances_seats() -> None:
    places = _by_code(s.cantons(200))
    assert len(s.CANTONS) == 26 and sum(s.CANTONS.values()) == 8_670_300
    given = {code for code, place in places.items() if place.given}
    assert given == {"UR", "OW", "NW", "GL", "AI"}
    assert {code: places[code].seats for code in s.CANTONS} == dict.fromkeys(s.CANTONS, 1) | ORDINANCE
    extra = sorted((p for p in places.values() if p.extra), key=lambda p: -(p.share % 1))
    # Markić, N. 24: thirteen are left, in this order but for St. Gallen, whose remainder he misprints.
    assert [p.code for p in extra] == ["VS", "ZG", "BE", "AG", "SH", "SG", "SZ", "VD", "JU", "BL", "ZH", "GE", "GR"]
    assert 200 - len(given) - len(extra) == 182
    assert s.CANTONS["ZH"] / places["ZH"].share == pytest.approx(43_563)
    next_ones = sorted((p for p in places.values() if not p.extra and not p.given), key=lambda p: -(p.share % 1))
    assert [p.code for p in next_ones[:2]] == ["LU", "BS"] and len(next_ones) + len(extra) == 21


def test_basel_would_lose_a_seat_to_a_council_of_203() -> None:
    fewer, more = _by_code(s.cantons(202)), _by_code(s.cantons(203))
    assert (fewer["BS"].seats, more["BS"].seats) == (5, 4)
    assert {code for code in s.CANTONS if more[code].seats > fewer[code].seats} == {"FR", "TG"}
    for seats in range(s.CANTONS_SEATS[0], s.CANTONS_SEATS[1] + 1):
        assert sum(place.seats for place in s.cantons(seats)) == seats


# ── whom a rule favours ──────────────────────────────────────────────────────


def test_dhondt_favours_the_largest_as_pukelsheims_formula_has_it() -> None:
    by_formula = [(sum(1 / i for i in range(k, 5)) - 1) / 2 for k in range(1, 5)]
    assert by_formula == pytest.approx([0.542, 0.042, -0.208, -0.375], abs=5e-4)
    assert s.bias("dhondt").beyond == pytest.approx(by_formula, abs=0.025)
    for method in ("remainder", "sainte"):
        assert s.bias(method).beyond == pytest.approx([0] * 4, abs=0.02)


def test_the_mean_of_2000_elections_scatters_by_nearly_two_per_cent() -> None:
    def gain(votes: tuple[int, ...]) -> float:
        return s.apportion("dhondt", votes, s.BIAS_SEATS).seats[0] - votes[0] * s.BIAS_SEATS / s.BIAS_VOTES

    scatter = stdev(gain(s.election(run)) for run in range(s.BIAS_RUNS)) / s.BIAS_RUNS**0.5
    assert scatter / (13 / 24) == pytest.approx(0.018, abs=5e-4)


def test_of_the_2000_elections_so_many_leave_the_rounding() -> None:
    assert (s.BIAS_RUNS, s.BIAS_SEATS, s.LISTS) == (2000, 30, 4)
    assert [s.bias(method).outside for method in s.METHODS] == [0, 276, 3]


def test_the_random_votes_add_up_and_split_evenly() -> None:
    elections = [s.election(run) for run in range(s.BIAS_RUNS)]
    assert all(sum(votes) == 1_000_000 and list(votes) == sorted(votes, reverse=True) for votes in elections)
    # The largest of four parts of a line cut blindly: 25/48 of it in the mean.
    mean = sum(votes[0] for votes in elections) / s.BIAS_RUNS / 1e6
    assert mean == pytest.approx(25 / 48, abs=0.01)


# ── the refusals and the checks ──────────────────────────────────────────────


def test_the_engine_refuses_what_makes_no_sense() -> None:
    for votes in ((0, 0, 0, 0), (10, -10, 20, 0)):
        with pytest.raises(ValueError, match="somebody has to vote"):
            s.apportion("dhondt", votes, 5)
    with pytest.raises(ValueError, match="at least one seat"):
        s.shares((1, 1), 0)
    with pytest.raises(ValueError, match="one of remainder, dhondt, sainte"):
        s.apportion("lots", (1, 1), 3)
    with pytest.raises(ValueError, match="275 to 350 seats"):
        s.states(351)
    with pytest.raises(ValueError, match="100 to 300 seats"):
        s.cantons(99)
    with pytest.raises(ValueError, match="4 lists of at most 1000 votes"):
        s.Task(votes=(1001, 0, 0, 0))
    with pytest.raises(ValueError, match="at most 60 seats"):
        s.Task(seats=61)
    assert s.losers("remainder", (1, 1), 1) == ()


def test_the_checks_hold() -> None:
    results = {r.key: r for r in checks.results("seats")}
    exact = {key: (r.expected, r.measured) for key, r in results.items() if key != "bias"}
    assert exact == {"paradox": (1, 1), "alabama": (7, 7), "dhondt": (4, 4), "sainte": (3, 3), "zurich": (36, 36)}
    assert results["bias"].expected == pytest.approx(0.5417, abs=1e-4)
    assert results["bias"].measured == pytest.approx(0.5220, abs=1e-4)
    assert s.apportion("remainder", (600, 600, 200, 0), 10).seats == (4, 4, 2, 0)
