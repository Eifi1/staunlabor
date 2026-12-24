"""The washboard road (``washboard_road.py``): every figure its page states, the
growth rate against the equation of motion, the critical speed, the road under
many passes, where the model ends, the refusals and the check cases."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import washboard_figures
from staunlabor.domain.experiments import washboard_road as wr

START = wr.Blade()
#: What the papers report and the page repeats: a rolling wheel's critical speed in the
#: laboratory (m/s), the passes a ripple took for its own length in the simulation, the
#: exponents of the critical speed with the mass (Percier 2013; Bitbol 2009), Bitbol's
#: density of sand (kg/m³) and critical Froude number of a blade, and the lengths of the
#: ripples on roads and their greatest height (m; Both, Hong and Kurtze 2001: "between
#: 0.5 and 1 m, and amplitude up to 50 mm").
ROAD_RIPPLES_M, ROAD_HEIGHT_M = (0.5, 1.0), 0.05
#: Percier 2013: the blades of Figure 10 (kg), its critical speed at 300 g (m/s; measured or
#: from the paper's model, it does not clearly say), and the measured
#: ripple that grew fastest at 1.1 m/s with 0.3 kg of sand before the blade (Figure 9, m).
PAPER_KG = (0.15, 1.7)
PAPER_MS = 0.9
MEASURED_HEAP_KG, MEASURED_RIPPLE_M = 0.3, 0.195
WHEEL_MS = 1.5
WHEEL_PASSES = (200, 300)
EXPONENT_MODEL, EXPONENT_MEASURED = 0.35, 0.25
SAND_KG_M3 = 1201.0
BLADE_WIDTH_M = 0.145
FROUDE_BLADE = 2.58


def driven(speed_ms: float, seed: int = 1, mass_kg: float = 0.3) -> tuple[wr.Road, int]:
    """The road when the blade first takes off, and the passes made until then."""
    road, blade = wr.graded(seed), wr.Blade(speed_ms, mass_kg)
    for n in range(1000):
        after = wr.drive(road, blade)
        if after.leaves:
            return road, n
        road = after.road
    raise AssertionError("the blade never takes off")


def test_the_page_starts_above_the_critical_speed_of_a_light_blade():
    f = washboard_figures(START)
    assert f.grows
    assert f.critical_ms == pytest.approx(0.89, abs=0.005)
    assert f.critical_ms * 3.6 == pytest.approx(3.2, abs=0.05)
    assert f.ripples == 12
    assert f.wavelength_m == pytest.approx(0.21, abs=0.005)
    assert 100 * (f.factor - 1) == pytest.approx(9.4, abs=0.05)
    assert f.growth == pytest.approx(0.0896, abs=5e-5)
    assert f.creep_m == pytest.approx(0.012, abs=0.0005)
    assert f.wavelength_m / f.creep_m == pytest.approx(18, abs=0.5)
    assert f.limit_m == pytest.approx(0.013, abs=0.0005)


def test_a_slower_blade_smooths_the_same_road():
    slow = washboard_figures(replace(START, speed_ms=0.6))
    assert not slow.grows
    assert 100 * (1 - slow.factor) == pytest.approx(5.9, abs=0.05)
    road, _ = driven(1.2)
    before = wr.look(road).height_m
    for _ in range(40):
        road = wr.drive(road, wr.Blade(0.6)).road
    assert wr.look(road).height_m < before / 10


def test_the_graded_road_becomes_eleven_ripples_in_33_passes():
    fresh = wr.look(wr.graded(1)).height_m
    assert fresh == pytest.approx(0.0023, abs=5e-5)
    road, passes = driven(1.2)
    assert passes == 33
    seen = wr.look(road)
    assert seen.ripples == 11
    assert seen.height_m == pytest.approx(0.0127, abs=5e-5)
    # A faster blade takes off after fewer passes, over lower ripples.
    quick, fewer = driven(1.6)
    assert fewer == 10
    assert wr.look(quick).height_m < seen.height_m
    # Another road, much the same washboard.
    assert all(30 <= driven(1.2, seed)[1] <= 40 and wr.look(driven(1.2, seed)[0]).ripples == 11 for seed in (2, 3, 4))


def test_one_speed_parts_smoothing_from_rippling_at_every_mass():
    for mass in (0.1, 0.15, 0.3, 0.5, 0.75, 1.0):
        edge = wr.critical_ms(mass)
        for i in range(181):
            speed = 0.2 + i / 100
            assert washboard_figures(wr.Blade(speed, mass)).grows == (speed > edge)


def test_a_heavier_blade_must_go_faster_and_makes_longer_ripples():
    light, heavy = wr.critical_ms(0.1), wr.critical_ms(1.0)
    assert light == pytest.approx(0.58, abs=0.005)
    assert heavy == pytest.approx(1.39, abs=0.005)
    exponent = math.log10(heavy / light)
    assert exponent == pytest.approx(0.38, abs=0.005)
    assert EXPONENT_MEASURED < EXPONENT_MODEL < exponent
    assert washboard_figures(wr.Blade(0.6, 0.1)).wavelength_m == pytest.approx(0.10, abs=0.005)
    assert washboard_figures(wr.Blade(1.4, 1.0)).wavelength_m == pytest.approx(0.50, abs=0.005)


def test_the_measured_ripple_is_a_third_longer_than_the_models():
    # The paper names the sand before the blade; its equation (4) makes the blade of it.
    blade = wr.FRICTION * MEASURED_HEAP_KG
    assert blade == pytest.approx(0.168)
    here = washboard_figures(wr.Blade(1.1, blade)).wavelength_m
    assert here == pytest.approx(0.147, abs=0.0005)
    assert MEASURED_RIPPLE_M / here == pytest.approx(1.33, abs=0.01)


def test_the_blades_are_the_papers_and_the_ripples_shorter_than_a_roads():
    assert PAPER_KG[0] <= START.mass_kg <= wr.MOST_KG < PAPER_KG[1]
    assert wr.critical_ms(0.3) == pytest.approx(PAPER_MS, rel=0.01)
    assert washboard_figures(START).wavelength_m < ROAD_RIPPLES_M[0] < ROAD_RIPPLES_M[1]
    assert wr.look(driven(1.2)[0]).height_m < ROAD_HEIGHT_M


def test_the_measured_sand_would_put_the_critical_speed_a_seventh_higher(monkeypatch: pytest.MonkeyPatch):
    chosen = wr.critical_ms(0.3)
    monkeypatch.setattr(wr, "SAND_KG_M2", SAND_KG_M3 * BLADE_WIDTH_M)
    assert wr.critical_ms(0.3) == pytest.approx(1.02, abs=0.005)
    assert wr.critical_ms(0.3) / chosen == pytest.approx(1.15, abs=0.01)


def test_the_papers_froude_number_comes_out_of_its_equation():
    # Bitbol 2009, Figure 4: Fr 2.04 at 0.684 m/s with 0.0785 kg and a blade 0.120 m wide.
    def froude(v: float, sand: float, mass: float) -> float:
        return v**2 / 9.80665 * math.sqrt(sand / mass)

    assert froude(0.684, SAND_KG_M3 * 0.120, 0.0785) == pytest.approx(2.04, abs=0.005)
    # In this model the number at the critical speed is not one, but of the same size.
    here = [froude(wr.critical_ms(m), wr.SAND_KG_M2, m) for m in (0.1, 0.3, 1.0)]
    assert here == pytest.approx([1.3, 1.8, 2.4], abs=0.05)
    assert all(abs(math.log(n / FROUDE_BLADE)) < math.log(2.1) for n in here)


def test_the_creep_is_forwards_and_far_quicker_than_a_wheels():
    for speed in (0.4, 0.8, 1.2, 1.6, 2.0):
        for ripples in range(8, 21):
            assert wr.creep_m(wr.Blade(speed), ripples) > 0
    f = washboard_figures(START)
    assert f.wavelength_m / f.creep_m < min(WHEEL_PASSES) / 10
    assert pytest.approx(5.4) == WHEEL_MS * 3.6


def test_the_heap_before_the_blade_never_runs_out_before_it_takes_off():
    # The model would also end where the heap M came to naught; the lift always comes first.
    for speed in (1.0, 1.2, 2.0):
        road, _ = driven(speed)
        after = wr.drive(road, wr.Blade(speed)).road
        most = sum(
            wr.SAND_KG_M2 * math.hypot(a.re - b.re, a.im - b.im) / wr.wavenumber(n)
            for n, a, b in zip(range(wr.FEWEST, wr.MOST + 1), road, after, strict=True)
        )
        assert most < 0.3 / wr.FRICTION


def test_a_pass_grows_and_shifts_a_single_ripple_as_its_gain_says():
    blade = wr.Blade(1.2)
    empty = wr.Wave(0.0, 0.0)
    road = tuple(wr.Wave(0.001, 0.0) if n == 12 else empty for n in range(wr.FEWEST, wr.MOST + 1))
    after = wr.drive(road, blade)
    assert not after.leaves
    assert wr.look(after.road).height_m == pytest.approx(0.002 * washboard_figures(blade).factor, rel=1e-2)
    shape = wr.heights(after.road, 1000)
    crest = shape.index(max(shape[:84])) * wr.LAP_M / 1000
    assert crest == pytest.approx(wr.creep_m(blade, 12), abs=wr.LAP_M / 1000)


def test_the_blade_takes_off_over_one_ripple_at_the_height_the_page_names():
    blade = wr.Blade(1.2)
    f = washboard_figures(blade)
    empty = wr.Wave(0.0, 0.0)
    for share, leaves in ((0.98, False), (1.02, True)):
        before = f.limit_m / 2 / f.factor * share
        road = tuple(wr.Wave(before, 0.0) if n == 12 else empty for n in range(wr.FEWEST, wr.MOST + 1))
        assert wr.drive(road, blade).leaves is leaves


@pytest.mark.parametrize("speed", [0.19, 2.01, math.nan, math.inf])
def test_refuses_a_speed_outside_the_papers(speed: float):
    with pytest.raises(ValueError, match="m/s"):
        wr.Blade(speed_ms=speed)


@pytest.mark.parametrize("mass", [0.05, 1.1, math.nan])
def test_refuses_a_mass_outside_the_papers(mass: float):
    with pytest.raises(ValueError, match="kg"):
        wr.Blade(mass_kg=mass)
    with pytest.raises(ValueError, match="kg"):
        wr.critical_ms(mass)


def test_refuses_what_is_no_road_no_wave_and_no_seed():
    with pytest.raises(ValueError, match="ripples to the lap"):
        wr.gain(START, 3)
    with pytest.raises(ValueError, match="ripples to the lap"):
        wr.drive(wr.graded(1)[:-1], START)
    with pytest.raises(ValueError, match="1 to 1000 places"):
        wr.heights(wr.graded(1), 0)
    for seed in (-1, 2**32, True):
        with pytest.raises(ValueError, match="32 bits"):
            wr.graded(seed)


def test_its_check_cases_hold():
    said = {r.key: r for r in results("washboard")}
    assert set(said) == {"light", "heavy", "rate", "stepped", "takeoff"}
    assert all(r.deviation <= r.tolerance for r in said.values())
    assert said["light"].measured == pytest.approx(0.68, abs=0.005)
    assert said["heavy"].measured == pytest.approx(1.35, abs=0.005)
    assert all(said[key].deviation < 0.03 for key in ("light", "heavy"))


def test_a_bump_grows_when_the_blade_leaps_more_than_a_ninth_too_high():
    slow, fast = (abs(wr.gain(wr.Blade(v), 12)) / wr.IMPRINT - 1 for v in (0.6, 1.2))
    assert 100 * slow == pytest.approx(5, abs=0.5)
    assert 100 * fast == pytest.approx(22, abs=0.5)
    assert pytest.approx(11, abs=0.2) == 100 * (1 / wr.IMPRINT - 1)
