"""The bending jet's engine against what its page says.

Every figure in the page's catalogue sentences is asserted here: how far the water lands
aside, by the charge and by the dipoles alone; the lamp oil, as it is and conducting; the
shielded nozzle; the share of the charge that arrives in time; where ions come free; the
measurement between the plates; the refusals; and the checks' words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import jet_deflection as engine
from staunlabor.domain.experiments import polarwater_figures

pytestmark = pytest.mark.unit

TAP = engine.liquid("tap")
PURE = engine.liquid("pure")
OIL = engine.liquid("kerosene")


def test_the_comb_bends_the_water_by_the_charge_it_draws_into_the_drops():
    f = polarwater_figures(TAP)
    assert (TAP.charge_nc, TAP.distance_cm) == (-20, 4)
    assert f"{10 * f.shift_cm:.0f}" == "23"
    assert f"{f.charge_uc_kg:.0f}" == "44"
    assert f.ratio is not None and round(f.ratio, -2) == 300
    # By the dipoles alone nobody would see it.
    assert f"{10 * f.dipole_shift_cm:.2f}" == "0.05"


def test_lamp_oil_falls_straight_unless_it_conducts():
    f = polarwater_figures(OIL)
    assert (f"{10 * f.shift_cm:.2f}", f"{10 * f.dipole_shift_cm:.2f}") == ("0.02", "0.02")
    assert f"{100 * f.share:.3f}" == "0.006"
    conducting = polarwater_figures(replace(OIL, log_sigma=TAP.log_sigma))
    assert f"{10 * conducting.shift_cm:.0f}" == "29"
    # And polar water that conducts as badly falls as straight.
    assert polarwater_figures(replace(TAP, log_sigma=OIL.log_sigma)).shift_cm < 0.01


def test_polarity_alone_would_make_a_difference_of_less_than_four():
    water, oil = ((eps - 1) / (eps + 2) for eps in (TAP.eps, OIL.eps))
    assert (f"{water:.2f}", f"{oil:.2f}") == ("0.96", "0.25")
    assert 3.8 < water / oil < 4
    a, b = polarwater_figures(TAP), polarwater_figures(OIL)
    assert a.dipole_pull * TAP.density / (b.dipole_pull * OIL.density) == pytest.approx(water / oil)


def test_the_share_goes_with_the_conductivity_alone():
    assert f"{100 * engine.share(PURE.log_sigma):.0f}" == "97"
    assert engine.share(TAP.log_sigma) > 0.9999
    # Half of the charge arrives at 0.18 µS/m.
    low, high = -9.0, -5.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (middle, high) if engine.share(middle) < 0.5 else (low, middle)
    half = 10**low
    assert f"{1e6 * half:.2f}" == "0.18"
    assert f"{10**PURE.log_sigma / half:.0f}" == "31"
    assert round(half / 10**OIL.log_sigma, -3) == 18_000
    assert 10**OIL.log_sigma == pytest.approx(10e-12)
    time = (math.sqrt(engine.NOZZLE_M_S**2 + 2 * engine.G * engine.THREAD_M) - engine.NOZZLE_M_S) / engine.G
    assert f"{time:.3f}" == "0.027"


def test_a_shielded_nozzle_leaves_the_drops_uncharged_and_straight():
    for distance in (3.0, 4.0, 15.0):
        f = polarwater_figures(replace(TAP, shielded=True, distance_cm=distance))
        assert (f.share, f.charge_uc_kg, f.charge_pull, f.ratio, f.field_kv_m) == (0, 0, 0, 0, 0)
        assert f.shift_cm == f.dipole_shift_cm < 0.02


def test_the_comb_s_sign_does_not_matter_and_none_means_no_pull():
    assert engine.fall(replace(TAP, charge_nc=20.0)) == engine.fall(TAP)
    f = polarwater_figures(replace(TAP, charge_nc=0.0))
    assert (f.shift_cm, f.charge_pull, f.dipole_pull, f.ratio) == (0, 0, 0, None)


def test_the_nearer_and_the_stronger_the_comb_the_further_the_jet_bends():
    by_distance = [polarwater_figures(replace(TAP, distance_cm=d)).shift_cm for d in (3, 4, 6, 10, 15)]
    assert by_distance == sorted(by_distance, reverse=True)
    by_charge = [polarwater_figures(replace(TAP, charge_nc=q)).shift_cm for q in (0, 2, 5, 10, 20)]
    assert by_charge == sorted(by_charge)


def test_no_drop_reaches_the_comb_within_the_bounds():
    """Not the lightest liquid beside the strongest, nearest comb: the engine has no end but the floor."""
    lightest = engine.Setup(200.0, 700.0, engine.MOST_LOG_SIGMA, 20.0, 3.0)
    for x, y in engine.fall(lightest):
        assert math.hypot(3 - x, 7 - y) > 2.5
    assert engine.fall(lightest)[-1][1] == 100 * engine.FLOOR_M


def test_a_drop_without_a_comb_falls_as_everything_falls():
    path = engine.fall(replace(TAP, charge_nc=0.0))
    speed = math.sqrt(engine.NOZZLE_M_S**2 + 2 * engine.G * engine.THREAD_M)
    for k, (x, y) in enumerate(path[:-1]):
        t = k * engine.KEEP * engine.STEP_S
        assert x == 0
        assert y == pytest.approx(3 + 100 * (speed * t + engine.G * t * t / 2))
    # The page's words: steps of 0.2 ms, 30 cm, a thread of 3 cm by 2 mm, 1 m/s, the comb 7 cm down.
    assert (engine.STEP_S, engine.FLOOR_M, engine.THREAD_M) == (2e-4, 0.3, 0.03)
    assert (engine.THREAD_RADIUS_M, engine.NOZZLE_M_S, engine.COMB_BELOW_M) == (1e-3, 1, 0.07)


def test_ions_come_free_in_water_at_a_fortieth_of_the_distance():
    water, oil = polarwater_figures(TAP).bjerrum_nm, polarwater_figures(OIL).bjerrum_nm
    assert (f"{water:.2f}", f"{oil:.1f}", f"{oil / water:.0f}") == ("0.71", "28.5", "40")


def test_the_charge_is_the_one_measured_between_the_plates():
    assert (engine.PLATE_V, engine.PLATE_GAP_M, engine.PLATE_SHIFT_M, engine.PLATE_BELOW_M) == (700, 0.02, 0.016, 0.2)
    assert f"{1e7 * engine.COUPLING:.1f}" == "7.8"
    # The times of fall in the check's legend.
    inside = math.sqrt(2 * engine.PLATE_INSIDE_M / engine.G)
    whole = math.sqrt(2 * (engine.PLATE_INSIDE_M + engine.PLATE_BELOW_M) / engine.G)
    assert (f"{inside:.3f}", f"{whole - inside:.3f}") == ("0.096", "0.128")


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"eps": 0.5}, "permittivity is 1 to 200"),
        ({"density": 600.0}, "density is 700 to 2000"),
        ({"log_sigma": 0.0}, "power of ten is -12 to -1"),
        ({"charge_nc": 21.0}, "comb's charge is -20 to 20"),
        ({"charge_nc": math.nan}, "comb's charge"),
        ({"distance_cm": 2.0}, "comb's distance is 3 to 15"),
    ],
)
def test_a_setup_outside_its_bounds_is_refused(change: dict[str, float], words: str):
    with pytest.raises(ValueError, match=words):
        replace(TAP, **change)


def test_an_unknown_liquid_is_refused():
    with pytest.raises(ValueError, match="the liquid is one of"):
        engine.liquid("petrol")


def test_the_checks_hold_as_their_words_say():
    shown = {r.key: r for r in results("polarwater")}
    assert all(r.deviation <= r.tolerance for r in shown.values())
    assert list(shown) == ["plates", "ions", "bjerrum", "dipoles", "share", "shift"]
    assert f"{shown['plates'].measured:.1f}" == "27.2"
    assert f"{shown['plates'].setting['charge_nc']:.0f}" == "-16"
    assert f"{shown['ions'].measured:.2f}" == "0.28"
    # The source took distilled water: even the purest would carry nearly as much.
    assert 0.96 < engine.share(PURE.log_sigma) / engine.share(TAP.log_sigma) < 1
    assert f"{shown['dipoles'].measured:.3f}" == "0.068"
    assert f"{engine.G / shown['dipoles'].measured:.0f}" == "144"
    assert f"{shown['share'].measured:.1f}" == "96.9"
    assert f"{shown['shift'].measured:.1f}" == "2.3"
    f = polarwater_figures(TAP)
    assert (f"{f.field_kv_m:.1f}", f"{f.charge_uc_kg:.1f}") == ("56.2", "43.6")
