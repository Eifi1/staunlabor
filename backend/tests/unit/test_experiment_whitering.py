"""The white ring in the tube against the physics its page states: every figure of the prose is asserted here."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import whitering as checks
from staunlabor.domain.experiments import graham_ring as engine

pytestmark = pytest.mark.unit

PAGE = engine.Tube()
F = engine.figures(PAGE)
#: The textbook's place: the ways as the speeds.
TEXTBOOK = F.speed_ratio / (1 + F.speed_ratio)
#: Einarsrud et al. (Phys. Rev. E 57, 6767, 1998): the tube in cm, the ways' ratio "found … to be 2.25", and "after 30 minutes".
GLASS_CM, GLASS_WAYS, GLASS_MIN = 150.0, 2.25, 30.0


def _share(nh3: float, hcl: float) -> float:
    return engine.first_ring(engine.Tube(nh3, hcl)).share


def test_the_page_starts_in_a_metre_of_tube_with_ammonia_the_stronger():
    assert (PAGE.nh3_hpa, PAGE.hcl_hpa, PAGE.length_cm) == (490.0, 220.0, 100.0)
    # Near the pressures the thesis computes with: 370 and 164 mm Hg.
    assert pytest.approx(490, rel=0.01) == 370 * engine.TORR_HPA
    assert pytest.approx(220, rel=0.01) == 164 * engine.TORR_HPA


def test_an_ammonia_molecule_flies_at_607_metres_a_second_and_hydrogen_chloride_at_415():
    assert f"{F.nh3_m_s:.0f}" == "607" and f"{F.hcl_m_s:.0f}" == "415"
    assert f"{F.speed_ratio:.2f}" == "1.46"
    assert f"{engine.TEMPERATURE_K - 273.15:.0f}" == "23"
    # Straight ahead, a metre would take it less than two thousandths of a second.
    assert 0.0016 < 1 / F.nh3_m_s < 0.0017


def test_the_first_ring_shows_after_eight_minutes_at_56_cm_and_the_molecule_has_flown_277_km():
    assert f"{100 * F.first_share:.0f}" == "56" and f"{F.first_s / 60:.1f}" == "7.6"
    assert f"{F.flown_km:.0f}" == "277" and f"{F.ways:.2f}" == "1.29"


def test_the_textbook_would_have_it_at_59_cm_and_the_wandering_ring_passes_there_after_22_minutes():
    assert f"{100 * TEXTBOOK:.0f}" == "59"
    course = engine.drift(PAGE)
    pairs = list(itertools.pairwise(zip(course.seconds, course.shares, strict=True)))[engine.EARLY :]
    (t0, x0), (t1, x1) = next(p for p in pairs if p[0][1] <= TEXTBOOK < p[1][1])
    assert f"{(t0 + (t1 - t0) * (TEXTBOOK - x0) / (x1 - x0)) / 60:.0f}" == "22"


def test_the_last_ring_stands_at_77_cm_and_is_all_but_reached_after_seven_hours():
    assert f"{100 * F.last_share:.0f}" == "77"
    course = engine.drift(PAGE)
    assert 7 < course.seconds[-1] / 3600 < 7.5
    assert course.shares[-1] == pytest.approx(F.last_share, abs=0.001)
    assert course.shares[engine.EARLY] == F.first_share


def test_equal_sources_part_the_way_by_the_root_of_the_diffusivities_and_come_to_rest_at_their_ratio():
    f = engine.figures(engine.Tube(300.0, 300.0))
    assert f"{f.diffusivity_ratio:.2f}" == "1.49" and f"{f.ways:.2f}" == "1.22"
    assert f.ways == pytest.approx(math.sqrt(f.diffusivity_ratio), rel=1e-9)
    assert f"{100 * f.first_share:.0f}" == "55" and f"{100 * f.last_share:.0f}" == "60"
    assert f.last_share / (1 - f.last_share) == pytest.approx(f.diffusivity_ratio, rel=1e-12)
    # In cm²/s, over an atmosphere of 760 Torr.
    in_air = [torr_cm2_s / 760 for torr_cm2_s in (engine.NH3_TORR_CM2_S, engine.HCL_TORR_CM2_S)]
    assert [f"{d:.3f}" for d in in_air] == ["0.232", "0.155"]
    # The diffusivities' errors carried on: 1.49 ± 0.12.
    relative = math.hypot(
        engine.NH3_ERROR / engine.NH3_TORR_CM2_S,
        engine.HCL_ERROR / engine.HCL_TORR_CM2_S,
    )
    assert f"{f.diffusivity_ratio * relative:.2f}" == "0.12"


def test_weak_ammonia_pulls_the_ring_to_its_own_side_though_its_molecules_are_the_faster():
    weak = engine.figures(engine.Tube(5.0, 220.0))
    assert f"{100 * weak.first_share:.0f}" == "46" and f"{100 * weak.last_share:.0f}" == "3"
    assert weak.nh3_m_s > weak.hcl_m_s
    course = engine.drift(engine.Tube(5.0, 220.0))
    assert course.shares[-1] < course.shares[engine.EARLY] < 0.5


def test_twice_the_tube_takes_four_times_as_long_and_the_ring_keeps_its_place():
    quarter, half = (engine.first_ring(engine.Tube(length_cm=length)) for length in (25.0, 50.0))
    assert f"{quarter.seconds:.0f}" == "29" and f"{half.seconds:.0f}" == "114"
    assert half.seconds == pytest.approx(4 * quarter.seconds, rel=1e-12)
    assert F.first_s == pytest.approx(16 * quarter.seconds, rel=1e-12)
    assert quarter.share == pytest.approx(F.first_share, rel=1e-12)


def test_the_seventeen_measurements_run_from_29_to_65_percent_and_the_model_is_within_six():
    places = [1 - x for _, x in engine.MEASURED]
    assert len(places) == 17
    assert f"{100 * min(places):.0f}" == "29" and f"{100 * max(places):.0f}" == "65"
    off = [abs(engine.first_ring(engine.by_ratio(r)).share - (1 - x)) for r, x in engine.MEASURED]
    assert max(off) < 0.06 and f"{100 * sum(off) / len(off):.0f}" == "2"
    ratios = [r for r, _ in engine.MEASURED]
    assert min(ratios) == 0.0017 and max(ratios) == 50.5319


def test_a_metre_and_a_half_takes_17_minutes_here_and_took_30_in_the_experiment():
    """Einarsrud et al. (1998) blame the glass."""
    f = engine.figures(engine.Tube(length_cm=GLASS_CM))
    assert f"{f.first_s / 60:.0f}" == "17" and f"{f.ways:.1f}" == "1.3"
    assert GLASS_WAYS == 2.25 and GLASS_MIN == 30
    assert f.ways < GLASS_WAYS and f.first_s / 60 < GLASS_MIN


def test_the_error_function_is_python_s_and_the_threshold_is_met():
    for k in range(1, 160):
        assert engine.erfc(k / 40) == pytest.approx(math.erfc(k / 40), rel=1e-7)
    assert engine.erfc(0.0) == 1.0 and engine.erfc(50.0) == 0.0
    for hpa in (0.3, 5.0, 220.0, 700.0):
        assert hpa * math.erfc(engine.reach(hpa)) == pytest.approx(engine.SEEN_TORR * engine.TORR_HPA, rel=1e-9)
    assert pytest.approx((0.0394 + 0.0441) / 2, rel=0.05) == engine.SEEN_TORR
    assert engine.SEEN_TORR == 0.04 and f"{engine.SEEN_TORR * engine.TORR_HPA:.3f}" == "0.053"


def test_the_first_ring_is_where_both_gases_have_the_same_pressure():
    for tube in (PAGE, engine.Tube(5.0, 700.0, 30.0), engine.Tube(0.3, 0.3)):
        first = engine.first_ring(tube)
        profile = engine.drift(tube).profiles[engine.EARLY]
        cell = int(first.share * engine.CELLS)
        assert profile[cell] <= 1e-9 and profile[cell + 1] >= -1e-9


def test_the_drift_keeps_its_ends_and_never_leaves_the_tube():
    for tube in (PAGE, engine.Tube(0.3, 700.0), engine.Tube(700.0, 0.3, 20.0)):
        course = engine.drift(tube)
        assert len(course.seconds) == len(course.shares) == engine.EARLY + engine.LATE + 1
        assert all(b > a for a, b in itertools.pairwise(course.seconds))
        assert all(p[0] == -tube.nh3_hpa and p[-1] == tube.hcl_hpa for p in course.profiles)
        assert all(0 <= x <= 1 for x in course.shares)
        assert all(math.isfinite(v) for p in course.profiles for v in p)
        assert course.shares[-1] == pytest.approx(engine.last_share(tube), abs=0.001)


def test_at_rest_the_pressures_fall_evenly_to_the_ring():
    last = engine.drift(PAGE).profiles[-1]
    for i in range(0, 70, 10):
        assert last[i] == pytest.approx(-490 * (1 - i / 100 / F.last_share), abs=1.0)


def test_half_as_many_steps_of_the_tube_give_the_same_way(monkeypatch: pytest.MonkeyPatch):
    rough = engine.drift(PAGE).shares[engine.EARLY + 1 :: 10]
    monkeypatch.setattr(engine, "CELLS", 50)
    assert engine.drift(PAGE).shares[engine.EARLY + 1 :: 10] == pytest.approx(rough, abs=0.002)


def test_the_chart_holds_the_stronger_source_at_the_page_s_start():
    assert engine.by_ratio(50.0) == engine.Tube(490.0, 9.8)
    assert engine.by_ratio(0.01) == engine.Tube(220 * 0.01, 220.0)
    assert engine.by_ratio(490 / 220) == engine.Tube(490.0, 490 / (490 / 220))


@pytest.mark.parametrize("bad", [0.2, 701.0, math.nan, math.inf])
def test_the_engine_refuses_a_source_outside_its_bounds(bad: float):
    with pytest.raises(ValueError, match=r"0\.3 to 700 hPa"):
        engine.Tube(nh3_hpa=bad)
    with pytest.raises(ValueError, match=r"0\.3 to 700 hPa"):
        engine.Tube(hcl_hpa=bad)


@pytest.mark.parametrize("bad", [19.0, 201.0, math.nan])
def test_the_engine_refuses_a_tube_too_short_or_too_long(bad: float):
    with pytest.raises(ValueError, match="20 to 200 cm"):
        engine.Tube(length_cm=bad)


def test_the_six_checks_hold():
    assert [c.key for c in checks.CASES] == ["speeds", "flight", "alike", "weak", "last", "root"]
    assert [c.key for c in checks.CASES if c.derived] == ["root"]
    values = {c.key: (c.expected(), c.measured()) for c in checks.CASES}
    for case in checks.CASES:
        expected, measured = values[case.key]
        assert abs(measured - expected) <= case.tolerance * expected, case.key
    shown = {key: f"{expected:.3f} {measured:.3f}" for key, (expected, measured) in values.items()}
    assert shown == {
        "speeds": "1.465 1.463",
        "flight": "606.633 606.633",
        "alike": "0.541 0.555",
        "weak": "0.427 0.450",
        "last": "0.769 0.768",
        "root": "1.221 1.221",
    }
    assert f"{checks.CASES[2].setting['nh3_hpa']:.0f}" == "296" and f"{checks.CASES[3].setting['nh3_hpa']:.1f}" == "3.8"
