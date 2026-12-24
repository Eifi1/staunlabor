"""The enzyme's engine against the kinetics its page states.

Every figure in the page's catalogue sentences is asserted here: 16.7 mM, which
is 5.7 g of table sugar in a litre, half speed there, nine tenths at 150 mM; twice
the sugar 1.81 times as fast at 2 mM and 1.03 at 256; the waiting of 8.35 and 0.07
seconds; the fructose's third, its 94 instead of 97 %; the helpers counted, 0.4999
over 2000 seconds and 68 against 77 in the first minute; the law's assumption,
49.96, 47.5 and 33 %, the last 31 to 38 by the assumed letting go; the jars of 1913, 29 readings 1.8 percentage points off; the
law against the mass-action rates, and the 1913 integral against its equation
stepped; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import (
    enzyme_advance,
    enzyme_begin,
    enzyme_figures,
    enzyme_full_equations,
    enzyme_jar_minutes,
    enzyme_kinetics,
)

pytestmark = pytest.mark.unit

Bench = enzyme_kinetics.Bench
PAGE = Bench()
SEED = enzyme_kinetics.EXHIBIT_SEED

#: English Wikipedia's table of six enzymes ("Michaelis–Menten kinetics",
#: §Applications, read 2026-12-23): k_cat, a second.
TURNOVERS = {
    "chymotrypsin": 0.14,
    "pepsin": 0.50,
    "tRNA synthetase": 7.6,
    "ribonuclease": 7.9e2,
    "carbonic anhydrase": 4.0e5,
    "fumarase": 8.0e2,
}
#: Sucrose, C₁₂H₂₂O₁₁, grams a mole.
SUCROSE_G_MOL = 12 * 12.011 + 22 * 1.008 + 11 * 15.999


def split_after(start_mm: float, minutes: float) -> float:
    """The share of a jar split after ``minutes``, by halving on the integral."""
    low, high = 0.0, 1 - 1e-12
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if enzyme_jar_minutes(start_mm, middle) < minutes else (low, middle)
    return low


def test_the_page_starts_with_twelve_helpers_and_little_sugar():
    assert (PAGE.sugar_mm, PAGE.helpers, PAGE.fructose_mm, SEED) == (2.0, 12, 0.0, 1913)
    f = enzyme_figures(PAGE)
    assert f"{100 * f.busy:.0f} {100 * f.empty:.0f}" == "11 89" and f.blocked == 0
    assert f"{f.all_per_s:.2f}" == "1.28"


def test_at_16_7_mm_a_helper_is_busy_half_its_time_and_nine_times_that_makes_nine_tenths():
    assert enzyme_figures(Bench(16.7)).busy == 0.5
    assert enzyme_figures(Bench(9 * 16.7)).busy == pytest.approx(0.9, rel=1e-12)
    assert f"{9 * 16.7:.0f}" == "150"
    # In grams of table sugar in a litre.
    assert f"{SUCROSE_G_MOL / 1000:.2f}" == "0.34" and f"{16.7 * SUCROSE_G_MOL / 1000:.1f}" == "5.7"


def test_twice_the_sugar_is_nearly_twice_as_fast_only_while_there_is_little():
    gains = {s: enzyme_figures(Bench(float(s))).doubled for s in (2, 256)}
    assert f"{gains[2]:.2f}" == "1.81" and f"{gains[256]:.2f}" == "1.03"
    assert enzyme_figures(Bench(16.7)).doubled == pytest.approx(4 / 3, rel=1e-12)
    for b in (PAGE, Bench(40.0, 5, 120.0), Bench(300.0, 1, 10.0)):
        twice = enzyme_figures(Bench(2 * b.sugar_mm, b.helpers, b.fructose_mm))
        assert enzyme_figures(b).doubled == pytest.approx(twice.busy / enzyme_figures(b).busy, rel=1e-12)
        # Twice the helpers are twice as fast, always.
        many = enzyme_figures(Bench(b.sugar_mm, 2 * b.helpers, b.fructose_mm))
        assert many.all_per_s == pytest.approx(2 * enzyme_figures(b).all_per_s, rel=1e-12)
    # Never faster than a piece a second: the hands are never quite always full.
    assert enzyme_figures(Bench(1024.0)).busy < 1


def test_more_sugar_shortens_only_the_waiting():
    little, much = enzyme_figures(PAGE), enzyme_figures(Bench(256.0))
    assert f"{little.wait_s:.2f}" == "8.35" and f"{much.wait_s:.2f}" == "0.07"
    assert little.work_s == much.work_s == 1.0
    for f in (little, much, enzyme_figures(Bench(30.0, 3, 90.0))):
        # A piece in work + wait seconds is as many a second as the law has.
        assert 1 / (f.work_s + f.wait_s) == pytest.approx(f.busy, rel=1e-12)
    assert enzyme_figures(Bench(4.0)).wait_s == pytest.approx(little.wait_s / 2, rel=1e-12)


def test_fructose_takes_hands_but_enough_sugar_crowds_it_out():
    f = enzyme_figures(Bench(16.7, 12, 58.8))
    assert f.busy == pytest.approx(1 / 3, rel=1e-12) and f.half_mm == pytest.approx(33.4, rel=1e-12)
    # The same speed at twice the sugar.
    assert enzyme_figures(Bench(2 * 16.7, 12, 58.8)).busy == pytest.approx(0.5, rel=1e-12)
    crowded = enzyme_figures(Bench(512.0, 12, 58.8)).busy, enzyme_figures(Bench(512.0)).busy
    assert [f"{100 * share:.0f}" for share in crowded] == ["94", "97"]
    for b in (Bench(1.0, 24, 300.0), Bench(80.0, 2, 7.0)):
        g = enzyme_figures(b)
        assert g.busy + g.blocked + g.empty == pytest.approx(1, rel=1e-12)
    # Glucose is in the way less: it takes more of it to double K_m.
    assert enzyme_kinetics.KG_MM == 91.0 > enzyme_kinetics.KF_MM == 58.8


def test_the_law_is_the_balance_of_catching_letting_go_and_splitting():
    e = enzyme_kinetics
    for b in (PAGE, Bench(16.7), Bench(100.0, 12, 200.0)):
        f = enzyme_figures(b)
        catch = (e.LET_GO_PER_S + e.SPLIT_PER_S) / e.KM_MM
        assert catch * b.sugar_mm * f.empty == pytest.approx((e.LET_GO_PER_S + e.SPLIT_PER_S) * f.busy, rel=1e-12)
        assert e.RIVAL_OFF_PER_S / e.KF_MM * b.fructose_mm * f.empty == pytest.approx(
            e.RIVAL_OFF_PER_S * f.blocked, rel=1e-12, abs=1e-15
        )


def test_the_helpers_counted_come_to_the_law_and_a_short_count_shows_the_chance():
    b = Bench(16.7, 24)
    end = enzyme_advance(b, enzyme_begin(b, SEED), 2000.0)
    assert f"{end.split / (24 * 2000):.4f}" == "0.4999"
    minute = enzyme_advance(PAGE, enzyme_begin(PAGE, SEED), 60.0)
    assert minute.split == 68 and f"{60 * enzyme_figures(PAGE).all_per_s:.0f}" == "77"
    # With fructose and another seed as well.
    b = Bench(16.7, 24, 58.8)
    assert enzyme_advance(b, enzyme_begin(b, 7), 2000.0).split / 48_000 == pytest.approx(1 / 3, rel=0.02)


def test_the_helpers_reach_the_same_place_in_one_step_or_in_many():
    b = Bench(40.0, 9, 30.0)
    whole = enzyme_advance(b, enzyme_begin(b, SEED), 30.0)
    bits = enzyme_begin(b, SEED)
    for k in range(1, 301):
        bits = enzyme_advance(b, bits, k / 10)
    assert bits == whole
    assert set(whole.holds) <= {enzyme_kinetics.EMPTY, enzyme_kinetics.BUSY, enzyme_kinetics.BLOCKED}
    assert all(at is None or 0 < at <= 30 for at in whole.split_at)


def test_every_other_piece_is_let_go_unsplit_and_the_assumed_rates_leave_the_law_alone():
    e = enzyme_kinetics
    assert e.LET_GO_PER_S / (e.LET_GO_PER_S + e.SPLIT_PER_S) == 0.5 and 1 / e.RIVAL_OFF_PER_S == 1.0
    before = enzyme_figures(Bench(16.7, 12, 58.8))
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(e, "LET_GO_PER_S", 9.0)
        patch.setattr(e, "RIVAL_OFF_PER_S", 0.3)
        b = Bench(16.7, 24, 58.8)
        assert enzyme_figures(Bench(16.7, 12, 58.8)) == before
        assert enzyme_advance(b, enzyme_begin(b, SEED), 2000.0).split / 48_000 == pytest.approx(1 / 3, rel=0.03)


def test_the_law_holds_where_enzyme_is_scarce_and_fails_where_it_is_not():
    share = {pieces: enzyme_full_equations(16.7, 16.7 / pieces) for pieces in (1000, 10, 1)}
    assert f"{100 * share[1000]:.2f}" == "49.96"
    assert f"{100 * share[10]:.1f}" == "47.5" and f"{100 * share[1]:.0f}" == "33"
    # Where X is largest it is the law's for the sugar left by then: just under two thousandths less.
    left = share[1000] / (1 - share[1000])
    assert 0.0015 < 1 - left < 0.002


def test_how_far_it_fails_hangs_on_the_assumed_letting_go():
    """As many places as pieces: 31 % if none is ever let go unsplit, towards 38 % if nearly all are."""
    e = enzyme_kinetics
    shares = []
    with pytest.MonkeyPatch.context() as patch:
        for let_go in (0.0, 0.1, 1.0, 10.0, 100.0):
            patch.setattr(e, "LET_GO_PER_S", let_go)
            shares.append(enzyme_full_equations(16.7, 16.7))
            # With one to a thousand it stays at half, whatever is assumed.
            assert enzyme_full_equations(16.7, 0.0167) == pytest.approx(0.5, abs=0.001)
    assert shares == sorted(shares)
    assert f"{100 * shares[0]:.0f} {100 * shares[-1]:.0f}" == "31 38"
    # The end of it: caught and let go in balance, (1 - x)² = x.
    balance = (3 - math.sqrt(5)) / 2
    assert shares[-1] < balance and f"{100 * balance:.0f}" == "38"


def test_the_jars_of_1913_lie_near_the_curves():
    jars = enzyme_kinetics.JARS.values()
    readings = [(start, minutes, share) for start, rows in jars for minutes, share in rows]
    assert [start for start, _ in jars] == [20.8, 41.6, 83.0, 166.7, 333.0] and len(readings) == 31
    shown = [r for r in readings if r[1] <= 250]
    assert len(shown) == 29 and sorted(m for _, m, _ in readings if m > 250) == [1052, 1372]
    off = [100 * (split_after(start, minutes) - share) for start, minutes, share in shown]
    assert f"{math.sqrt(sum(d * d for d in off) / len(off)):.1f}" == "1.8"
    assert max(map(abs, off)) < 4.5


def test_the_integral_of_1913_solves_its_equation():
    """``dP/dt = C·S/(S + K_m·(1 + P/K_F + P/K_G))`` by Runge–Kutta, against the closed form."""
    e = enzyme_kinetics
    top = e.CONST_PER_MIN * e.KM_MM
    # As Johnson and Goody reckon it from the constant: 0.76 mM a minute.
    assert f"{top:.2f}" == "0.76"
    for start in (20.8, 333.0):

        def slope(p: float, start: float = start) -> float:
            s = start - p
            return top * s / (s + e.KM_MM * (1 + p / e.KF_MM + p / e.KG_MM))

        p, h = 0.0, 0.05
        for _ in range(2000):
            a = slope(p)
            b = slope(p + h / 2 * a)
            c = slope(p + h / 2 * b)
            p += h / 6 * (a + 2 * b + 2 * c + slope(p + h * c))
        assert enzyme_jar_minutes(start, p / start) == pytest.approx(100.0, rel=1e-9)


def test_measured_enzymes_split_from_0_14_to_400_000_times_a_second():
    assert len(TURNOVERS) == 6
    assert min(TURNOVERS, key=TURNOVERS.__getitem__) == "chymotrypsin" and min(TURNOVERS.values()) == 0.14
    assert max(TURNOVERS, key=TURNOVERS.__getitem__) == "carbonic anhydrase" and max(TURNOVERS.values()) == 400_000


def test_the_engine_refuses_what_no_bench_can_be():
    for bad in (0.0, 2000.0, math.nan):
        with pytest.raises(ValueError, match="the sugar is"):
            Bench(sugar_mm=bad)
    with pytest.raises(ValueError, match="the fructose is"):
        Bench(fructose_mm=-1.0)
    for helpers in (0, 49, 2.5, True):
        with pytest.raises(ValueError, match="the helpers are"):
            Bench(helpers=helpers)  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="a seed"):
        enzyme_begin(PAGE, -1)
    shift = enzyme_advance(PAGE, enzyme_begin(PAGE, SEED), 5.0)
    for until in (4.0, 1e6, math.nan):
        with pytest.raises(ValueError, match="the clock runs on"):
            enzyme_advance(PAGE, shift, until)
    with pytest.raises(ValueError, match="the helpers it began with"):
        enzyme_advance(Bench(helpers=3), shift, 6.0)
    with pytest.raises(ValueError, match="a jar starts"):
        enzyme_jar_minutes(0.0, 0.5)
    with pytest.raises(ValueError, match="the share split"):
        enzyme_jar_minutes(83.0, 1.0)
    with pytest.raises(ValueError, match="the sugar is"):
        enzyme_full_equations(0.0, 1.0)
    with pytest.raises(ValueError, match="the enzyme is"):
        enzyme_full_equations(16.7, 0.0)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("enzyme")}
    assert list(found) == ["half", "rival", "turned", "counted", "scarce", "middle"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [key for key, r in found.items() if r.derived] == ["scarce"]
    assert found["turned"].expected == pytest.approx(5.175) and f"{found['turned'].expected - 1:.3f}" == "4.175"
    assert f"{100 / math.sqrt(24 * 2000 / 2):.2f}" == "0.65" and found["counted"].tolerance == 0.02
    assert f"{100 * found['scarce'].measured:.2f}" == "49.96" and found["scarce"].tolerance == 0.003
    assert f"{found['middle'].measured:.1f}" == "126.0" and found["middle"].expected == 125.0
    assert f"{100 * 0.0032 / 0.0454:.0f}" == "7" and found["middle"].tolerance == 0.07
