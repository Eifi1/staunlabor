"""The wing's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's wing at 6°, bent by
4 %, in 30 m/s of wind; its 68 kg on a square metre and the 7 kg of the longer-way story; the
air above 14.6 ms and 44 cm ahead; the flat plate; the symmetric wing and the one flown upside
down; the wind tunnel's NACA 0012, which lets go beyond 17.13°; the loads of three aeroplanes;
the air's push downwards against the lift; the refusals; and the checks' figures.
"""

from __future__ import annotations

import cmath
import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import wing as wing_checks
from staunlabor.domain.experiments import thin_wing, wing_figures
from staunlabor.domain.experiments.thin_wing import Wing

pytestmark = pytest.mark.unit

PAGE = Wing()


def test_the_page_s_wing_carries_68_kg_a_square_metre_and_the_story_a_tenth():
    f = wing_figures(PAGE)
    assert (PAGE.angle_deg, PAGE.camber_pct, PAGE.thickness_pct, PAGE.speed_m_s) == (6.0, 4.0, 12.0, 30.0)
    assert f"{f.carries_kg:.0f} {f.story_kg:.0f}" == "68 7"
    assert f"{f.cl:.2f} {f.story_cl:.2f}" == "1.21 0.12"
    assert 0.09 < f.story_kg / f.carries_kg < 0.11
    assert f"{100 * f.upper:.0f} {100 * f.lower:.0f}" == "105 99"
    # The way over is 6 % longer.
    assert f"{100 * (f.upper / f.lower - 1):.0f}" == "6"
    assert f"{f.circulation:.1f}" == "18.2"
    assert f"{f.zero_deg:.1f}" == "-4.2"
    assert not f.strained


def test_the_air_above_is_14_6_ms_earlier_44_cm_of_wind_and_never_waits():
    f = wing_figures(PAGE)
    assert f"{f.lead_ms:.1f} {f.lead_cm:.0f}" == "14.6 44"
    # The thin wing's rule would give 61 cm: this one is neither thin nor at a small angle.
    assert f"{100 * f.cl / 2:.0f}" == "61"
    # Far behind the wing the two are as far apart as ever.
    above, below = (thin_wing.path(PAGE, side * thin_wing.NEAR, 4.0) for side in (1, -1))
    for x in (1.0, 2.0, 3.9):
        gap = thin_wing.arrival(below, x) - thin_wing.arrival(above, x)
        assert 0.43 < gap < 0.62
    # At the same angle twice the wind halves the time, not the way, and carries four times as much.
    twice = wing_figures(Wing(speed_m_s=60.0))
    assert twice.lead_ms == pytest.approx(f.lead_ms / 2) and twice.lead_cm == pytest.approx(f.lead_cm)
    assert twice.carries_kg == pytest.approx(4 * f.carries_kg)


def test_a_flat_plate_lifts_with_as_long_a_way_above_as_below():
    f = wing_figures(Wing(5.0, 0.0, 0.0))
    assert f.cl == pytest.approx(2 * math.pi * math.sin(math.radians(5)), rel=1e-12)
    assert f"{f.carries_kg:.0f}" == "31"
    # From where the air parts, a little under the nose, the ways differ by one and a half per cent.
    assert f"{100 * (f.upper / f.lower - 1):.1f}" == "1.5"
    assert f"{f.story_kg:.0f}" == "2"


def test_a_symmetric_wing_lifts_when_tilted_and_an_upside_down_one_too():
    level = wing_figures(Wing(0.0, 0.0))
    assert level.cl == level.lead_cm == level.story_cl == level.down_deg == 0.0
    tilted = wing_figures(Wing(6.0, 0.0))
    assert f"{tilted.carries_kg:.0f} {tilted.story_kg:.0f} {tilted.lead_cm:.0f}" == "40 5 24"
    turned = wing_figures(Wing(8.0, -4.0))
    assert f"{turned.carries_kg:.0f} {turned.story_kg:.0f}" == "26 5"
    # The other way round it is the same wing in a mirror.
    mirrored = wing_figures(Wing(-6.0, -4.0))
    assert mirrored.cl == pytest.approx(-wing_figures(PAGE).cl)
    assert mirrored.lead_ms == pytest.approx(-wing_figures(PAGE).lead_ms, rel=1e-6)


def test_without_lift_the_two_come_almost_together():
    thin = Wing(-4.574, 4.0, 0.0)
    f = wing_figures(thin)
    assert abs(f.carries_kg) < 0.05 and 0 < f.lead_cm < 1
    # Quite together only without a bend; the page's own wing, laid where it carries nothing, is a good centimetre apart.
    still = Wing(wing_figures(PAGE).zero_deg)
    assert abs(wing_figures(still).carries_kg) < 0.05
    assert f"{wing_figures(still).lead_cm:.1f}" == "1.2"
    assert wing_figures(Wing(0.0, 0.0)).lead_cm == 0.0


def test_a_strongly_bent_wing_near_no_lift_carries_with_the_air_below_ahead():
    f = wing_figures(Wing(9.0, -8.0))
    assert f"{f.carries_kg:.0f} {f.lead_cm:.1f}" == "5 -2.7"
    assert not f.strained


def test_the_lead_does_not_depend_on_the_steps(monkeypatch):
    for w in (PAGE, Wing(18.0, 8.0), Wing(18.0, 0.0, 0.0)):
        coarse = thin_wing.lead(w)
        monkeypatch.setattr(thin_wing, "STEP", 0.005)
        assert thin_wing.lead(w) == pytest.approx(coarse, rel=3e-4)
        monkeypatch.undo()


def test_the_dust_stays_on_its_streamline_and_no_grain_enters_the_wing():
    for w in (PAGE, Wing(18.0, 8.0), Wing(-8.0, -8.0, 0.0)):
        f = thin_wing._flow(w)
        for offset in (thin_wing.NEAR, -thin_wing.NEAR, 0.1, -0.4):
            for x, y in thin_wing.path(w, offset, 2.0):
                assert thin_wing._stream(f, thin_wing._plane(f, x, y)) == pytest.approx(offset * f.chord, abs=2e-4)


def test_the_lift_is_the_air_s_push_downwards():
    """Through tall walls before and behind, ``∫ρ·u·v dy``: it comes in upwards and goes out
    downwards, half the lift each, the whole on walls high without end."""
    f = thin_wing._flow(PAGE)
    lift = f.gamma * f.chord  # ρVΓ for ρ = V = 1, in the profile's own units

    def upwards(x: float, high: float, steps: int = 40_000) -> float:
        total, h = 0.0, 2 * high / steps
        for k in range(steps):
            at = thin_wing._plane(f, x, -high + (k + 0.5) * h)
            v = (thin_wing._circle_speed(f, at) / (1 - 1 / at**2)).conjugate() / f.turn
            total += v.real * v.imag * h
        return total * f.chord**2

    for high, least in ((10.0, 0.86), (200.0, 0.99)):
        ahead, behind = upwards(-1.5, high), upwards(1.5, high)
        assert ahead > 0 > behind
        assert least < (ahead - behind) / lift < 1.0
    assert ahead / lift == pytest.approx(0.5, abs=0.01)
    assert f"{wing_figures(PAGE).down_deg:.1f}" == "3.4"


def test_the_shape_is_as_thick_and_as_bent_as_asked():
    for thickness in (3.0, 12.0, 18.0):
        outline = thin_wing.outline(Wing(0.0, 0.0, thickness))
        high = max(y for _, y in outline) - min(y for _, y in outline)
        assert 100 * high == pytest.approx(thickness, rel=6e-3)
        assert max(x for x, _ in outline) == pytest.approx(0.5) and min(x for x, _ in outline) == pytest.approx(-0.5)
    arc = thin_wing.outline(Wing(0.0, 4.0, 0.0))
    assert max(y for _, y in arc) == pytest.approx(0.04, rel=1e-5)


def test_the_wind_tunnel_s_wing_lets_go_beyond_17_degrees_and_the_model_does_not():
    best = max(thin_wing.MEASURED, key=lambda point: point[1])
    assert best == (17.13, 1.6116)
    after = thin_wing.MEASURED[thin_wing.MEASURED.index(best) + 1]
    assert after == (18.02, 0.9967) and f"{100 * (1 - after[1] / best[1]):.0f}" == "38"
    # Below that the model has 10 to 25 per cent too much, 13 at 10°.
    over = [thin_wing.lift_cl(Wing(a, 0.0)) / cl - 1 for a, cl in thin_wing.MEASURED if 2 < a < 17.5]
    assert min(over) > 0.09 and max(over) < 0.26
    assert f"{100 * over[4]:.0f}" == "13"
    assert thin_wing.lift_cl(Wing(18.0, 0.0)) > thin_wing.lift_cl(Wing(17.0, 0.0))
    assert wing_figures(Wing(10.0, 0.0)).strained and wing_figures(Wing(6.0, 8.0)).strained
    assert not wing_figures(Wing(9.5, 0.0)).strained


def test_the_loads_of_three_aeroplanes_a_small_one_flies_at_the_page_s_wind():
    assert f"{1055 / 15.14:.0f}" == "70"
    assert f"{62_820 / 91.04:.0f} {101_015 / 122.4:.0f}" == "690 825"
    assert 690 < wing_figures(Wing(speed_m_s=100.0)).carries_kg < 825
    assert f"{wing_figures(Wing(speed_m_s=100.0)).carries_kg:.0f}" == "758"
    assert 30 * 3.6 == 108 and 100 * 3.6 == 360


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"angle_deg": 19.0}, "the angle is -8 to 18"),
        ({"camber_pct": -9.0}, "the bend is -8 to 8"),
        ({"thickness_pct": -1.0}, "the thickness is 0 to 18"),
        ({"speed_m_s": math.nan}, "the wind is 10 to 100"),
    ],
)
def test_a_wing_out_of_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        Wing(**change)


def test_a_grain_out_of_bounds_is_refused():
    with pytest.raises(ValueError, match="off the dividing line"):
        thin_wing.path(PAGE, 0.0, 1.0)
    with pytest.raises(ValueError, match="behind the middle"):
        thin_wing.path(PAGE, 0.1, 9.0)
    with pytest.raises(ValueError, match="does not come that far"):
        thin_wing.arrival([(0.0, 0.0), (1.0, 0.0)], 2.0)


def test_the_wing_s_own_nose_is_where_the_map_puts_it():
    f = thin_wing._flow(PAGE)
    assert abs(cmath.phase(f.turn) - math.radians(6)) < 1e-15
    assert (
        min(
            math.dist(p, (0.5 * math.cos(math.radians(6)), -0.5 * math.sin(math.radians(6))))
            for p in thin_wing.outline(PAGE)
        )
        < 1e-12
    )


def test_the_checks_hold_as_their_words_say():
    by = {r.key: r for r in results("wing")}
    assert list(by) == ["plate", "circulation", "pressure", "lead", "warrior", "tunnel"]
    assert all(r.deviation <= r.tolerance for r in by.values())
    assert f"{by['plate'].expected:.4f} {by['plate'].measured:.4f}" == "0.5483 0.5476"
    assert f"{100 * by['plate'].deviation:.2f}" == "0.13"
    assert f"{by['circulation'].measured:.2f}" == "18.20"
    assert f"{by['pressure'].expected:.4f} {by['pressure'].measured:.4f}" == "1.2131 1.2131"
    assert f"{by['lead'].expected:.2f} {by['lead'].measured:.2f}" == "10.96 10.93"
    assert f"{by['warrior'].measured:.1f}" == "69.7"
    assert f"{wing_checks._WARRIOR_SPEED:.1f}" == "45.1"
    assert f"{by['tunnel'].expected:.2f} {by['tunnel'].measured:.2f}" == "1.07 1.21"
