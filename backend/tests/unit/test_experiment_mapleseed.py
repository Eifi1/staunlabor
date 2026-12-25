"""The maple seed that spins as it falls, against the physics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import mapleseed as checks
from staunlabor.domain.experiments import maple_seed as engine

pytestmark = pytest.mark.unit

PAGE = engine.Seed()
F = engine.figures(PAGE)

#: Read in the sources, stated in the prose.
#: Nave and others (2021), table 1, the natural Norway maple and the 3D-printed one: sink speed and turning.
NATURAL_M_S, NATURAL_SPREAD, NATURAL_RAD_S = 1.10, 0.24, 81.4
NATURAL_TIP_M_S = 3.20
PRINTED_MG, PRINTED_CM, PRINTED_M_S, PRINTED_RAD_S = 183.6, 5.0, 1.28, 93.7
WINDAGE_SPREAD = 0.39
#: Schaeffer and others (2024): nuts dipped in wax, sink speed against mass; and at how many times their mass they still turned.
WAXED_POWER = 0.12
WAXED_LEAST, WAXED_MOST = 1.3, 2.25


def _strips(what: int, start: float = 0.0, n: int = 4000) -> float:
    width = (1 - start) / n
    return math.fsum(engine.along(start + (i + 0.5) * width)[what] for i in range(n)) * width


def test_the_page_starts_with_the_measured_norway_maple_on_an_18_metre_tree():
    assert (PAGE.mass_mg, PAGE.area_cm2, PAGE.length_cm, PAGE.height_m, PAGE.wind_m_s) == (102.4, 4.8, 5.65, 18, 3)
    assert f"{F.loading_n_m2:.2f}" == "2.09"


def test_it_sinks_at_1_07_m_s_and_turns_ten_and_a_half_times_a_second():
    assert (f"{F.sink_m_s:.2f}", f"{F.turns_s:.1f}", f"{F.tip_m_s:.1f}") == ("1.07", "10.5", "2.7")
    assert abs(F.sink_m_s - NATURAL_M_S) < NATURAL_SPREAD
    assert f"{NATURAL_RAD_S / (2 * math.pi):.0f}" == "13"


def test_with_the_norway_maple_s_own_tip_speed_it_would_turn_12_3_times_a_second():
    # The page takes the rounded 2.5 for natural and printed seeds together; that is most of the gap to the measured 13.
    own = NATURAL_TIP_M_S / NATURAL_M_S
    assert f"{own:.1f}" == "2.9"
    turns = F.turns_s * own / engine.TIP_OVER_SINK
    assert f"{turns:.1f}" == "12.3"
    assert turns - F.turns_s > (NATURAL_RAD_S / (2 * math.pi) - F.turns_s) / 2


def test_flat_and_without_turning_it_would_sink_half_as_fast_again():
    assert f"{F.flat_m_s:.2f}" == "1.64"
    assert f"{F.flat_m_s / F.sink_m_s:.2f}" == "1.53"
    assert f"{F.as_plate:.1f}" == "2.3"


def test_from_18_m_it_takes_17_seconds_and_44_metres_the_flat_one_11_and_29():
    assert (f"{F.time_s:.0f}", f"{F.drift_m:.0f}") == ("17", "44")
    assert (f"{F.flat_time_s:.0f}", f"{F.flat_drift_m:.0f}") == ("11", "29")
    assert (engine.WINDAGE, WINDAGE_SPREAD) == (0.87, 0.39)


def test_the_two_coefficients_leave_no_torque_and_brake_threefold():
    assert _strips(0) == pytest.approx(1, abs=1e-7)
    assert _strips(1) == pytest.approx(0, abs=1e-7)
    assert (f"{F.lift:.2f}", f"{F.drag:.2f}") == ("0.88", "0.49")
    assert engine.DESCENT_FACTOR == 3 and engine.TIP_OVER_SINK == 2.5


def test_the_inner_72_per_cent_of_the_wing_drives_and_the_rest_holds_back():
    assert f"{F.drives_to:.2f}" == "0.72"
    assert engine.along(F.drives_to)[1] == pytest.approx(0, abs=1e-12)
    assert all(engine.along(s)[1] > 0 for s in (0.01, 0.3, 0.72))
    assert all(engine.along(s)[1] < 0 for s in (0.73, 0.9, 1.0))


def test_the_outer_half_carries_78_per_cent_and_the_tip_meets_the_air_2_7_times_as_fast():
    assert f"{F.outer_half:.2f}" == "0.78"
    assert F.outer_half == pytest.approx(_strips(0, start=0.5), abs=1e-7)
    assert f"{math.hypot(1, engine.TIP_OVER_SINK):.1f}" == "2.7"
    assert f"{math.hypot(1, engine.TIP_OVER_SINK) ** 2:.0f}" == "7"


def test_the_seed_covers_nine_per_cent_of_the_circle_its_tip_draws():
    assert f"{F.of_circle:.2f}" == "0.09"


def test_it_first_falls_at_1_69_m_s_and_has_settled_after_0_86_m():
    assert (f"{F.peak_m_s:.2f}", f"{F.settled_m:.2f}", f"{F.settled_s:.1f}") == ("1.69", "0.86", "0.7")
    for t in (F.settled_s + 0.01, 1.0, 2.0, 10.0):
        at = engine.spinning_at(PAGE, t)
        assert at.sink_m_s == pytest.approx(F.sink_m_s, rel=0.05)
        assert at.turns_s == pytest.approx(F.turns_s, rel=0.05)
    early = engine.spinning_at(PAGE, F.settled_s - 0.02)
    assert abs(early.sink_m_s / F.sink_m_s - 1) > 0.05 or abs(early.turns_s / F.turns_s - 1) > 0.05


def test_every_seed_starts_along_one_curve_the_faster_ones_later():
    heavy = engine.figures(replace(PAGE, mass_mg=4 * 51.2, area_cm2=4.8))
    assert heavy.settled_m / F.settled_m == pytest.approx(heavy.sink_m_s**2 / F.sink_m_s**2)
    rows = engine.start_curve()
    assert rows[-1][1] == pytest.approx(1, abs=1e-6)
    assert rows[-1][2] == pytest.approx(engine.TIP_OVER_SINK, abs=1e-6)


def test_twice_the_mass_sinks_1_41_times_as_fast_here_and_1_09_times_by_the_four_species_fit():
    twice = engine.figures(replace(PAGE, mass_mg=2 * PAGE.mass_mg))
    assert f"{twice.sink_m_s / F.sink_m_s:.2f}" == "1.41"
    assert f"{2**WAXED_POWER:.2f}" == "1.09"
    assert (WAXED_LEAST, WAXED_MOST) == (1.3, 2.25)


def test_the_length_changes_only_the_turning():
    long = engine.figures(replace(PAGE, length_cm=8.0))
    assert long.sink_m_s == F.sink_m_s
    assert long.time_s == F.time_s
    assert long.turns_s == pytest.approx(F.turns_s * 5.65 / 8)


def test_the_printed_seed_comes_out_within_three_per_cent():
    copy = engine.figures(
        engine.Seed(mass_mg=PRINTED_MG, area_cm2=PRINTED_MG * 1e-6 * 9.81 / 3.18 * 1e4, length_cm=PRINTED_CM)
    )
    assert (f"{copy.sink_m_s:.2f}", f"{copy.turns_s:.1f}") == ("1.32", "14.7")
    assert f"{PRINTED_RAD_S / (2 * math.pi):.1f}" == "14.9"
    assert abs(copy.sink_m_s / PRINTED_M_S - 1) < 0.031
    assert abs(copy.turns_s * 2 * math.pi / PRINTED_RAD_S - 1) < 0.02


def test_a_heavy_seed_from_a_metre_up_never_gets_going_and_is_no_slower_than_a_flat_one():
    seed = engine.Seed(mass_mg=250.0, area_cm2=2.0, height_m=1.0)
    f = engine.figures(seed)
    assert f.settled_m > seed.height_m
    assert f.time_s < f.flat_time_s


@pytest.mark.parametrize(
    "seed", [PAGE, engine.Seed(400, 2, 4.5, 1, 10), engine.Seed(30, 6, 8, 40, 10), replace(PAGE, height_m=2.0)]
)
def test_both_falls_reach_the_ground_when_the_figures_say(seed: engine.Seed):
    f = engine.figures(seed)
    for at, time, drift in ((engine.spinning_at, f.time_s, f.drift_m), (engine.flat_at, f.flat_time_s, f.flat_drift_m)):
        landed = at(seed, time)
        assert landed.fallen_m == pytest.approx(seed.height_m, rel=1e-9)
        assert landed.drift_m == pytest.approx(drift)
        assert at(seed, time + 100) == landed
        assert at(seed, 0.0).fallen_m == pytest.approx(0, abs=1e-9)
        ways = [at(seed, time * i / 40).fallen_m for i in range(41)]
        assert ways == sorted(ways)
        # The speed is the way's slope.
        slope = (at(seed, 0.6 * time + 1e-4).fallen_m - at(seed, 0.6 * time - 1e-4).fallen_m) / 2e-4
        assert slope == pytest.approx(at(seed, 0.6 * time).sink_m_s, rel=0.01)


def test_the_wings_sums_join_where_the_series_ends():
    low, high = engine._sums(engine.SMALL - 1e-9), engine._sums(engine.SMALL)
    assert low == pytest.approx(high, abs=1e-9)
    for a in (0.01, 0.3, 2.5):
        for n, value in enumerate(engine._sums(a)):
            strips = (
                math.fsum(((i + 0.5) / 4000) ** n * math.hypot(1, a * (i + 0.5) / 4000) for i in range(4000)) / 4000
            )
            assert value == pytest.approx(strips, abs=1e-7)


@pytest.mark.parametrize(
    ("field", "value", "words"),
    [
        ("mass_mg", 29, "30 to 400 mg"),
        ("area_cm2", 6.1, "2 to 6 square"),
        ("length_cm", 4.4, "4.5 to 8 cm"),
        ("height_m", 0.5, "1 to 40 m"),
        ("wind_m_s", math.nan, "0 to 10 m/s"),
    ],
)
def test_it_refuses_a_seed_that_is_none(field: str, value: float, words: str):
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **{field: value})


def test_it_refuses_a_time_before_the_start_and_a_place_off_the_wing():
    for at in (engine.spinning_at, engine.flat_at):
        with pytest.raises(ValueError, match="naught or more"):
            at(PAGE, -0.1)
    with pytest.raises(ValueError, match="0 to 1"):
        engine.along(1.1)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_every_check_case_holds(case):
    expected, measured = case.expected(), case.measured()
    assert abs(measured / expected - 1) <= case.tolerance
    engine.Seed(**case.setting)
    print(case.key, expected, measured)
