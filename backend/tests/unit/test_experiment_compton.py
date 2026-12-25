"""Light bounces like a ball: the engine against the physics its page states.

Every figure in the page's sentences is asserted here: 2.43 pm at a right angle and
4.85 straight back, whatever the light; molybdenum's X-rays from 70.8 to 73.2 pm, 3.4 %,
the electron's 580 eV, 44° and 14 300 km/s; Compton's four readings; a gamma ray of
2.2 pm three times as long after it is thrown back, its electron at 82 % of the speed of
light; green light's 0.0004 % and a kick a million times too small to free an electron;
a carbon atom 22 000 times as heavy; the balances of energy and momentum at the
sliders' ends; and the refusals.
"""

from __future__ import annotations

import itertools
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import compton_figures
from staunlabor.domain.experiments import compton_scattering as c

pytestmark = pytest.mark.unit

GREEN_PM = 550_000.0
GAMMA_PM = 2.2
#: Compton's readings (1923, p. 495 and Table I): the wavelength before, the angle, the wavelength after, pm.
READINGS = ((70.8, 90.0, 73.0), (2.2, 45.0, 3.0), (2.2, 90.0, 4.3), (2.2, 135.0, 6.8))


def of(wave_pm: float, angle_deg: float) -> c.ComptonFigures:
    return compton_figures(c.Bounce(wave_pm, angle_deg))


def test_the_lengthening_hangs_on_the_angle_alone():
    for wave in (*c.WAVES_PM, GAMMA_PM, 70.8, GREEN_PM):
        assert f"{of(wave, 90.0).shift_pm:.2f}" == "2.43"
        assert f"{of(wave, 180.0).shift_pm:.2f}" == "4.85"
        assert of(wave, 0.0).shift_pm == 0
    for angle in (1.0, 37.0, 90.0, 151.0):
        assert c.shift_pm(angle) == pytest.approx(c.COMPTON_PM * (1 - math.cos(math.radians(angle))), rel=1e-9)


def test_the_constants_are_nist_s():
    assert pytest.approx(2.42631023538, rel=1e-10) == c.COMPTON_PM
    assert pytest.approx(510_998.95069, rel=1e-9) == c.REST_EV
    assert f"{c.HC_EV_PM:.0f}" == "1239842"
    assert (f"{c.CARBON_EV:.1f}", f"{c.REST_EV / 1000:.1f}") == ("11.3", "511.0")
    assert (f"{c.PLANCK_J_S * 1e34:.3f}", f"{c.ELECTRON_KG * 1e31:.3f}", c.LIGHT_M_S) == ("6.626", "9.109", 299_792_458)


def test_compton_s_x_rays_at_a_right_angle():
    f = compton_figures(c.Bounce())
    assert f.outcome == "kicked"
    assert (f"{f.out_pm:.1f}", f"{100 * f.longer:.1f}") == ("73.2", "3.4")
    assert (f"{f.in_ev / 1000:.1f}", f"{f.out_ev / 1000:.1f}", f"{f.kick_ev:.0f}") == ("17.5", "16.9", "580")
    assert f"{f.electron_deg:.0f}" == "44"
    assert round(f.electron_c * c.LIGHT_M_S / 1000, -2) == 14_300
    # Atoms that take the push as a whole: carbon's mass over the electron's.
    assert round(12 * 1.66053906892e-27 / c.ELECTRON_KG, -3) == 22_000


def test_compton_s_readings_lie_by_the_curve_within_half_a_picometre():
    off = [after - of(before, angle).out_pm for before, angle, after in READINGS]
    assert max(map(abs, off)) < 0.5
    assert [f"{after - before:.1f}" for before, _, after in READINGS] == ["2.2", "0.8", "2.1", "4.6"]
    assert [f"{c.shift_pm(angle):.1f}" for _, angle, _ in READINGS] == ["2.4", "0.7", "2.4", "4.1"]


def test_a_gamma_ray_thrown_back_is_three_times_as_long_and_its_electron_nearly_as_fast_as_light():
    f = of(GAMMA_PM, 180.0)
    assert (f"{f.out_pm:.1f}", f"{f.out_pm / GAMMA_PM:.1f}") == ("7.1", "3.2")
    assert f"{100 * f.electron_c:.0f}" == "82"
    assert f.electron_deg == pytest.approx(0, abs=1e-9)


def test_green_light_changes_by_far_too_little_to_see_and_frees_no_electron():
    f = of(GREEN_PM, 90.0)
    assert f"{100 * f.longer:.4f}" == "0.0004"
    assert f"{1e6 * f.kick_ev:.0f}" == "10"
    assert f"{c.CARBON_EV / f.kick_ev / 1e6:.0f}" == "1"
    for wave, angle in itertools.product((380_000.0, 750_000.0), (1.0, 90.0, 180.0)):
        assert of(wave, angle).outcome == "held"


def test_the_outcome_tells_the_untouched_and_the_held_electron_apart():
    assert (of(70.8, 0.0).outcome, of(70.8, 0.0).electron_deg, of(70.8, 0.0).electron_c) == ("straight", None, 0)
    assert (of(70.8, 11.0).outcome, of(70.8, 11.3).outcome) == ("held", "kicked")
    assert of(GAMMA_PM, 1.0).outcome == "kicked"


@pytest.mark.parametrize(
    ("wave", "angle"), list(itertools.product((*c.WAVES_PM, GAMMA_PM, 70.8), (0.5, 60.0, 90.0, 180.0)))
)
def test_energy_and_momentum_are_kept(wave: float, angle: float):
    f = of(wave, angle)
    turn, lean = math.radians(angle), math.radians(f.electron_deg or 0)
    assert f.in_ev == pytest.approx(f.out_ev + f.kick_ev, rel=1e-12)
    # The electron's momentum times c from its speed, eV; the light's is its energy.
    moves = c.REST_EV * f.electron_c / math.sqrt(1 - f.electron_c**2)
    assert f.out_ev * math.cos(turn) + moves * math.cos(lean) == pytest.approx(f.in_ev, rel=1e-9)
    assert f.out_ev * math.sin(turn) == pytest.approx(moves * math.sin(lean), rel=1e-6, abs=1e-6 * f.in_ev)
    # Wikipedia's equation 4.
    if angle < 180:
        assert 1 / math.tan(lean) == pytest.approx((1 + c.COMPTON_PM / wave) * math.tan(turn / 2))
    assert 0 < f.electron_c < 1


def test_the_engine_refuses_what_the_page_does_not_offer():
    for wave in (1.4, 750_001.0, math.nan):
        with pytest.raises(ValueError, match=r"wavelength, pm, is 1\.5 to 750000"):
            of(wave, 90.0)
    for angle in (-1.0, 181.0, math.nan):
        with pytest.raises(ValueError, match="angle, degrees, is 0 to 180"):
            of(70.8, angle)


def test_the_six_checks_hold_and_their_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("compton")}
    assert list(found) == ["right", "back", "graphite", "gamma", "edge", "triangle"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert [r.key for r in found.values() if r.derived] == ["triangle"]
    assert f"{found['right'].expected:.3f}" == "2.426"
    assert (f"{found['back'].expected:.2f}", f"{found['back'].measured:.2f}") == ("4.84", "4.85")
    assert (f"{found['graphite'].expected:.1f}", f"{found['graphite'].measured:.2f}") == ("2.2", "2.43")
    assert (f"{found['gamma'].expected:.1f}", f"{found['gamma'].measured:.2f}") == ("6.8", "6.34")
    assert f"{found['edge'].expected:.1f}" == "477.4"
    assert f"{found['edge'].setting['wave_pm']:.2f}" == "1.87"
    assert f"{found['triangle'].expected:.2f}" == "44.03"
    # The sums by hand: 2 · 661.7/511.0 and the wave after over the one before.
    assert f"{2 * 661.7 / 511.0:.2f}" == "2.59" and f"{661.7 / 3.59:.1f}" == "184.3"
    assert f"{70.8 / 73.23:.4f}" == "0.9668"
