"""Cooling with light: the engine against the sources, and every figure the page's words state."""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import laser_cooling as e

pytestmark = pytest.mark.unit

LIGHT_M_S = 299_792_458.0


def per_metre(setup: e.Setup) -> float:
    """1/λ: how many hertz the light shifts for a metre a second."""
    return 1 / e.ATOMS[setup.atom][1]


def mean_kelvin(setup: e.Setup, cloud: e.Cloud, looks: int, apart: int) -> tuple[float, e.Cloud]:
    """The cloud's temperature, averaged over ``looks`` looks ``apart`` steps from each other."""
    total = 0.0
    for _ in range(looks):
        cloud = e.later(setup, cloud, apart)
        total += e.kelvin_of(setup, cloud)
    return total / looks, cloud


def test_the_page_starts_with_rubidium_dead_on_the_line():
    assert e.Setup() == e.Setup("rubidium", 0.0, 0.1)
    f = e.figures(e.Setup())
    assert f.settled_k is None and f.settled_m_s is None and f.brake_ms is None
    assert f.detuning_mhz == 0.0


def test_a_photon_pushes_rubidium_by_5_9_mm_a_second_and_an_atom_takes_thousands_a_millisecond():
    f = e.figures(e.Setup())
    assert f"{f.recoil_m_s * 1000:.1f}" == "5.9"
    assert f"{e.figures(e.Setup('sodium')).recoil_m_s * 1000:.0f}" == "29"
    assert f"{f.photons_ms:.0f}" == "7147"


def test_the_line_is_6_07_mhz_wide_one_part_in_63_million():
    f = e.figures(e.Setup())
    assert f"{f.width_mhz:.2f}" == "6.07"
    tone_mhz = LIGHT_M_S * per_metre(e.Setup()) / 1e6
    assert f"{tone_mhz / 1e6:.0f}" == "384"
    assert f"{tone_mhz / f.width_mhz / 1e6:.0f}" == "63"
    assert f"{e.figures(e.Setup('sodium')).width_mhz:.1f}" == "9.8"


def test_an_atom_at_a_metre_a_second_meets_nearly_twice_as_many_photons_from_ahead():
    setup = e.Setup(detuning=-0.5)
    assert f"{per_metre(setup) / 1e6:.2f}" == "1.28"
    assert f"{per_metre(setup) / 1e6 / e.figures(setup).width_mhz:.2f}" == "0.21"
    assert f"{e.rate_s(setup, 1.0) / e.rate_s(setup, -1.0):.1f}" == "1.9"
    # Above the line it is the other way round, on it both sides push alike.
    assert e.rate_s(e.Setup(detuning=0.5), 1.0) < e.rate_s(e.Setup(detuning=0.5), -1.0)
    assert e.push_m_s2(e.Setup(), 1.0) == pytest.approx(0.0, abs=1e-9)


def test_the_light_pushes_with_some_500_times_the_weight():
    setup = e.Setup(detuning=-0.5)
    most = max(abs(e.push_m_s2(setup, v / 100)) for v in range(1200))
    assert f"{most / 9.80665 / 100:.0f}" == "5"
    # Rising towards the runner below the line, whichever way it runs.
    assert e.push_m_s2(setup, 2.0) < 0 < e.push_m_s2(setup, -2.0)
    assert e.push_m_s2(e.Setup(detuning=0.5), 2.0) > 0


def test_the_brake_is_the_push_s_slope_at_rest_and_chang_s_friction():
    for setup in (e.Setup(detuning=-0.5), e.Setup("sodium", -1.3, 0.4), e.Setup(detuning=-0.1, power=1.0)):
        slope = e.push_m_s2(setup, 1e-3) / 1e-3
        brake = e.brake_ms(setup)
        assert brake is not None
        assert -1000 / slope == pytest.approx(brake, rel=1e-5)
    assert e.brake_ms(e.Setup(detuning=0.3)) is None


def test_the_limit_is_146_microkelvin_half_a_width_below_the_line():
    f = e.figures(e.Setup())
    assert f"{f.limit_k * 1e6:.0f}" == "146"
    assert f"{e.figures(e.Setup('sodium')).limit_k * 1e6:.0f}" == "235"
    # An atom there moves at about 20 cm/s, root mean square.
    assert f"{100 * math.sqrt(3 * e.BOLTZMANN * f.limit_k / e.ATOMS['rubidium'][0]):.0f}" == "20"
    # In fainter and fainter light the best tuning goes to half a width and the temperature to the limit.
    faint = e.figures(e.Setup(power=0.02))
    assert f"{faint.best_detuning:.2f}" == "-0.53" and f"{faint.best_k * 1e6:.0f}" == "154"


def test_at_the_page_s_strength_the_coldest_is_184_microkelvin_0_63_widths_below():
    best = e.figures(e.Setup(detuning=e.figures(e.Setup()).best_detuning))
    assert f"{best.best_detuning:.2f}" == "-0.63" and f"{best.detuning_mhz:.1f}" == "-3.8"
    assert best.settled_k == pytest.approx(best.best_k, rel=1e-12)
    assert best.settled_k is not None and best.settled_m_s is not None and best.brake_ms is not None
    assert f"{best.settled_k * 1e6:.0f}" == "184"
    assert f"{100 * best.settled_m_s:.0f}" == "23"
    assert f"{best.brake_ms:.2f}" == "0.43"
    for other in (-2.0, -1.0, -0.7, -0.6, -0.3):
        warmer = e.settled_k(e.Setup(detuning=other))
        assert warmer is not None and warmer > best.settled_k


def test_close_to_the_line_the_formula_ends_and_says_so():
    assert e.settled_k(e.Setup(detuning=-0.05)) is None and e.settled_k(e.Setup(detuning=-0.15)) is not None
    assert e.brake_ms(e.Setup(detuning=-0.05)) is not None
    # Wherever it holds, it lies far below the warm start.
    for atom, k, power in itertools.product(e.ATOMS, range(1, 41), (0.02, 0.1, 0.5, 1.0)):
        kelvin = e.settled_k(e.Setup(atom, -k / 20, power))
        assert kelvin is None or kelvin < e.START_K / 3


def test_from_an_airliner_s_speed_42_500_photons_2_2_ms_and_28_cm():
    f = e.figures(e.Setup())
    assert e.FAST_M_S * 3.6 == 900
    assert round(f.stop_photons, -2) == 42_500
    assert f"{f.stop_ms:.1f}" == "2.2" and f"{100 * f.stop_m:.0f}" == "28"
    # 11,400 times the weight; the Doppler shift at that speed is 53 widths.
    assert round(e.FAST_M_S / (f.stop_ms / 1000) / 9.80665, -2) == 11_400
    assert f"{e.FAST_M_S * per_metre(e.Setup()) / 1e6:.0f}" == "320"
    assert f"{e.FAST_M_S * per_metre(e.Setup()) / 1e6 / f.width_mhz:.0f}" == "53"
    # In a room of 20 °C rubidium moves faster still, 290 m/s root mean square.
    assert f"{math.sqrt(3 * e.BOLTZMANN * 293.15 / e.ATOMS['rubidium'][0]) / 10:.0f}" == "29"


def test_the_warm_cloud_is_sixty_atoms_at_10_millikelvin():
    setup = e.Setup()
    cloud = e.cloud(setup, 19)
    assert len(cloud.places) == len(cloud.speeds) == e.COUNT == 60 and cloud.steps == 0
    assert e.kelvin_of(setup, cloud) == pytest.approx(0.010, rel=1e-12)
    assert f"{math.sqrt(3 * e.BOLTZMANN * e.START_K / e.ATOMS['rubidium'][0]):.1f}" == "1.7"
    assert all(abs(x) <= e.BOX_M / 2 for place in cloud.places for x in place)
    assert e.cloud(setup, 19) == cloud and e.cloud(setup, 20) != cloud


def test_below_the_line_the_cloud_settles_where_the_formula_says():
    """The kicks and the push stepped against Chang and others' closed form, two atoms, two tunings."""
    for setup in (e.Setup(detuning=-0.65), e.Setup("sodium", -1.0, 0.1)):
        brake = e.brake_ms(setup)
        expected = e.settled_k(setup)
        assert brake is not None and expected is not None
        cloud = e.later(setup, e.cloud(setup, 3), round(4000 * brake))
        mean, _ = mean_kelvin(setup, cloud, 12, round(1000 * brake))
        assert mean == pytest.approx(expected, rel=0.08)


def test_above_the_line_and_on_it_the_cloud_grows_hotter():
    above = e.Setup(detuning=0.5)
    assert e.kelvin_of(above, e.later(above, e.cloud(above, 19), 3000)) > 0.3
    on = e.Setup()
    start = e.cloud(on, 19)
    later = e.kelvin_of(on, e.later(on, start, 10_000))
    assert 0.015 < later < 0.04


def test_a_cloud_heated_above_the_line_is_too_fast_for_the_brake_below_it():
    """The page's status "fast": at a tenth or less of a slow atom's brake the cold does not come within brake times."""

    def weaker(setup: e.Setup, cloud: e.Cloud) -> float:
        """How many times less well than a slow atom one of the cloud's usual speed along an axis is braked."""
        speed = math.sqrt(e.BOLTZMANN * e.kelvin_of(setup, cloud) / e.ATOMS[setup.atom][0])
        brake = e.brake_ms(setup)
        assert brake is not None
        return speed / (brake / 1000) / -e.push_m_s2(setup, speed)

    hot, below = e.Setup(detuning=0.5), e.Setup(detuning=-0.63)
    cloud = e.later(hot, e.cloud(hot, 19), 5000)
    assert e.kelvin_of(below, cloud) > 0.9 and weaker(below, cloud) > 10
    # Two brake times on it is still hotter than half a kelvin; the pre-cooled cloud is under 2 mK by then.
    assert e.kelvin_of(below, e.later(below, cloud, 860)) > 0.5
    assert e.kelvin_of(below, e.later(below, e.cloud(below, 19), 860)) < 0.002
    # The warm start is never told so, whatever is set.
    for atom, k, power in itertools.product(e.ATOMS, range(1, 41), (0.02, 0.1, 0.5, 1.0)):
        setup = e.Setup(atom, -k / 20, power)
        assert weaker(setup, e.cloud(setup, 19)) < 2


def test_going_on_in_two_goes_is_going_on_in_one():
    setup = e.Setup(detuning=-1.0)
    start = e.cloud(setup, 5)
    assert e.later(setup, e.later(setup, start, 7), 3) == e.later(setup, start, 10)
    assert e.later(setup, start, 10).steps == 10
    assert e.later(setup, start, 0) == start


def test_the_engine_refuses_what_no_laser_is():
    with pytest.raises(ValueError, match="rubidium or sodium"):
        e.Setup("gold")
    for detuning in (-2.1, 2.1, math.nan):
        with pytest.raises(ValueError, match="two line widths"):
            e.Setup(detuning=detuning)
    for power in (0.0, 1.1, math.inf):
        with pytest.raises(ValueError, match=r"0\.02 to 1 times"):
            e.Setup(power=power)
    for steps in (-1, e.MOST_STEPS + 1, True, 1.5):
        with pytest.raises(ValueError, match="naught to"):
            e.later(e.Setup(), e.cloud(e.Setup(), 1), steps)  # type: ignore[arg-type]


def test_sodium_s_expected_limit_is_six_times_what_was_found_in_1988():
    """Lett and others 1988, in Wikipedia's words: "as low as ~40 μK, 6 times lower than the expected 240"."""
    expected_uk, found_uk = 240, 40
    assert expected_uk / found_uk == 6
    assert e.figures(e.Setup("sodium")).limit_k * 1e6 == pytest.approx(expected_uk, rel=0.03)


def test_the_six_checks_hold_and_state_the_figures_of_their_words():
    found = {r.key: r for r in results("lasercooling")}
    assert list(found) == ["recoil", "limit", "photons", "tuned", "sodium", "stop"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found.values()] == [False] * 5 + [True]
    assert f"{found['photons'].expected:.0f}" == "7147"
    assert f"{found['tuned'].expected:.0f}" == "204"
    assert f"{found['sodium'].measured:.0f}" == "235"
    assert f"{found['stop'].expected:.0f}" == "42484"
    assert f"{e.ATOMS['rubidium'][0] * 250:.3e}" == "3.608e-23"
    assert f"{e.HBAR * 2 * math.pi * per_metre(e.Setup()):.3e}" == "8.492e-28"
