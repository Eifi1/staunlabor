"""The shooting star's engine against what its page says.

Every figure in the page's catalogue sentences is asserted here: the page's crumb, 5 mm and 0.05 g at 59 km/s,
brightest 103 km up and gone at 96, bright for 0.7 s; the one-gram crumb; the stone of a metre; what size, speed,
steepness and kind change; the single hits and the shock; the energy in TNT; the end of the marched path against the
integral's; the equations against a step by hand; the refusals; and the checks' figures held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.meteor import CASES
from staunlabor.domain.experiments import meteor_entry, meteor_figures

pytestmark = pytest.mark.unit

CRUMB = meteor_entry.Meteoroid()
STONE = meteor_entry.Meteoroid(kind="stone", diameter_mm=1000.0, speed_km_s=15.0)


def km(metres: float, digits: int = 0) -> str:
    return f"{metres / 1000:.{digits}f}"


def test_the_page_s_crumb_is_gone_in_seven_tenths_of_a_second():
    assert (CRUMB.kind, CRUMB.diameter_mm, CRUMB.speed_km_s, CRUMB.angle_deg) == ("comet", 5.0, 59.0, 45.0)
    f = meteor_figures(CRUMB)
    assert f"{f.mass_kg * 1000:.2f}" == "0.05"
    assert (km(f.peak_m), km(f.end_m)) == ("103", "96")
    assert f"{f.stretch.seconds:.1f}" == "0.7"
    assert km(f.stretch.from_m) == "125"
    # As bright as a star of magnitude 0.2, burnt out, and hardly slowed: 57.8 km/s.
    assert (f"{f.peak_magnitude:.1f}", f.sight, f.burnt) == ("0.2", "star", True)
    assert km(f.end_m_s, 1) == "57.8"
    assert f"{f.peak_mass_left:.0%}" == "30%"
    assert f"{f.peak_w:.0f}" == "436"


def test_a_bigger_crumb_goes_deeper_and_is_brighter_but_glows_no_longer():
    small, big = meteor_figures(replace(CRUMB, diameter_mm=1.0)), meteor_figures(replace(CRUMB, diameter_mm=10.0))
    assert km(small.peak_m - big.peak_m, 1) == "16.5"
    assert math.isclose(big.peak_w / small.peak_w, 1000)
    assert f"{small.peak_magnitude - big.peak_magnitude:.1f}" == "7.5"
    assert math.isclose(small.stretch.seconds, big.stretch.seconds, rel_tol=0.001)
    # One millimetre is just seen at 59 km/s, and no longer at 40.
    assert f"{small.peak_magnitude:.1f}" == "5.4" and small.sight == "star"
    assert meteor_figures(replace(CRUMB, diameter_mm=1.0, speed_km_s=40.0)).sight == "unseen"
    # Brighter than any planet, a fireball, from some 2 cm on.
    assert [meteor_figures(replace(CRUMB, diameter_mm=d)).sight for d in (18.0, 19.0)] == ["star", "fireball"]


def test_steeper_goes_deeper_and_is_over_sooner_and_stone_goes_deeper_than_comet():
    flat, steep = meteor_figures(replace(CRUMB, angle_deg=10.0)), meteor_figures(replace(CRUMB, angle_deg=90.0))
    assert flat.peak_m > steep.peak_m and flat.stretch.seconds > 5 * steep.stretch.seconds
    kinds = [meteor_figures(replace(CRUMB, kind=kind)).peak_m for kind in ("comet", "carbon", "stone")]
    assert [km(h) for h in kinds] == ["103", "90", "78"]


def test_a_stone_of_a_metre_goes_dark_with_a_fifth_of_it_left():
    f = meteor_figures(STONE)
    assert f"{f.mass_kg / 1000:.1f}" == "1.9"
    assert (km(f.peak_m), km(f.end_m), f.burnt, f.sight) == ("26", "11", False, "fireball")
    assert f"{f.end_mass_left:.0%}" == "22%" and f"{f.end_mass_left * f.mass_kg:.0f}" == "427"
    assert math.isclose(f.end_m_s, 3000)


def test_molecules_strike_the_crumb_singly_and_pile_up_ahead_of_the_stone():
    crumb, stone = meteor_figures(CRUMB), meteor_figures(STONE)
    assert f"{crumb.mean_path_m * 100:.0f}" == "19" and crumb.flow == "single"
    assert f"{stone.mean_path_m * 1e6:.0f}" == "4" and stone.flow == "shock"
    assert meteor_figures(replace(CRUMB, diameter_mm=20.0)).flow == "between"
    assert math.isclose(crumb.knudsen, crumb.mean_path_m / (0.0025 * crumb.peak_mass_left ** (1 / 3)))
    # The paper's own second figure, 83 cm at 110 km, is not this simple air's: 48 cm.
    assert f"{100 * meteor_entry.mean_path_m(110_000):.0f}" == "48"


def test_the_model_s_air_grows_2_7_fold_every_7_16_km():
    assert (meteor_entry.SCALE_M, meteor_entry.AIR_KG_M3, meteor_entry.DRAG) == (7160, 1.29, 1)
    denser = meteor_entry.height_m(CRUMB, 1.0) - meteor_entry.height_m(CRUMB, 2.718281828)
    assert math.isclose(denser, 7160, rel_tol=1e-6)
    # What the page says of the kinds, of the light and of the end.
    assert meteor_entry.KINDS == {"stone": (3700, 0.014e-6), "carbon": (2000, 0.042e-6), "comet": (750, 0.1e-6)}
    assert (meteor_entry.LIGHT_SHARE, meteor_entry.GONE, meteor_entry.DARK_M_S) == (0.002, 0.1, 3000)
    assert (meteor_entry.BRIGHT, meteor_entry.STEPS) == (0.1, 400)


def test_the_energy_in_tnt():
    assert [f"{meteor_entry.tnt(v):.0f}" for v in (11.0, 20.0, 40.0, 59.0, 72.0)] == ["14", "48", "191", "416", "620"]
    f = meteor_figures(CRUMB)
    assert math.isclose(f.energy_j, f.tnt * f.mass_kg * 4.184e6)
    # The Perseids' 58.8 km/s.
    assert round(58.8) == CRUMB.speed_km_s


@pytest.mark.parametrize("body", [CRUMB, STONE, replace(CRUMB, diameter_mm=0.2, speed_km_s=72.0, angle_deg=10.0)])
def test_the_marched_path_ends_where_the_integral_says(body):
    path, f = meteor_entry.path(body), meteor_figures(body)
    assert math.isclose(path.height_m[-1], f.end_m)
    assert math.isclose(path.speed_m_s[-1], f.end_m_s, rel_tol=1e-3)
    assert math.isclose(path.mass_left[-1], f.end_mass_left, rel_tol=2e-3)
    assert math.isclose(max(path.light_w), f.peak_w, rel_tol=2e-3)


def test_the_path_obeys_the_two_equations_it_comes_from():
    body = replace(CRUMB, kind="stone", speed_km_s=20.0, diameter_mm=50.0)
    path, mass = meteor_entry.path(body), meteor_entry.mass_kg(body)
    k = 330
    dt = path.time_s[k + 1] - path.time_s[k - 1]
    air = 1.29 * math.exp(-path.height_m[k] / 7160)
    front = math.pi * 0.025**2 * path.mass_left[k] ** (2 / 3)
    v = path.speed_m_s[k]
    braking = (path.speed_m_s[k + 1] - path.speed_m_s[k - 1]) / dt
    loss = mass * (path.mass_left[k + 1] - path.mass_left[k - 1]) / dt
    assert math.isclose(mass * path.mass_left[k] * braking, -air * v**2 * front, rel_tol=2e-3)
    assert math.isclose(loss, -0.014e-6 * air * v**3 * front, rel_tol=2e-3)
    assert math.isclose(path.light_w[k], 0.002 * -loss * v**2 / 2, rel_tol=2e-3)


@pytest.mark.parametrize(
    "change",
    [
        {"kind": "iron"},
        {"diameter_mm": 0.1},
        {"diameter_mm": 1001.0},
        {"diameter_mm": math.nan},
        {"speed_km_s": 10.9},
        {"speed_km_s": 73.0},
        {"angle_deg": 9.0},
        {"angle_deg": 91.0},
    ],
)
def test_a_body_outside_the_bounds_is_refused(change):
    with pytest.raises(ValueError):
        replace(CRUMB, **change)


def test_every_corner_of_the_bounds_has_its_figures():
    for kind in meteor_entry.KINDS:
        for size in (0.2, 1000.0):
            for speed in (11.0, 72.0):
                for angle in (10.0, 90.0):
                    f = meteor_figures(meteor_entry.Meteoroid(kind, size, speed, angle))
                    assert 0 < f.end_m <= f.stretch.to_m < f.peak_m < f.stretch.from_m < meteor_entry.TOP_M


def test_the_checks_hold_and_say_what_the_page_says():
    by_key = {r.key: r for r in results("meteor")}
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    assert km(by_key["end"].expected, 1) == "95.3"
    assert f"{by_key['kept'].expected:.3f}" == "0.220"
    assert f"{by_key['brightest'].expected:.3f}" == "0.296"
    assert f"{by_key['light'].expected:.0f}" == "443"
    assert f"{by_key['tnt'].expected:.0f}" == "416"
    assert km(by_key["height"].measured, 0) == "91"
    # The page ends 0.7 km above the formula, for it brakes and stops at a tenth; 30.2 % against 29.6, 436 W against 443.
    assert km(by_key["end"].measured - by_key["end"].expected, 1) == "0.7"
    assert (f"{by_key['brightest'].measured:.1%}", f"{by_key['brightest'].expected:.1%}") == ("30.2%", "29.6%")
    assert f"{by_key['light'].measured:.0f}" == "436"
    gram = meteor_figures(meteor_entry.Meteoroid(diameter_mm=13.66, speed_km_s=40.0))
    assert (f"{gram.mass_kg * 1000:.2f}", km(gram.end_m), f"{gram.stretch.seconds:.1f}") == ("1.00", "83", "1.0")
    # The share of the light is a model's for bodies of up to 2 mm, as the page says; its stone is far beyond it.
    light = next(c for c in CASES if c.key == "light")
    assert any("size range 10 µm to 2 mm" in s.quote for s in light.sources)
    # The page's faster crumb is brightest above the source's 76 to 100 km.
    assert meteor_figures(CRUMB).peak_m > 100_000
    assert [r.key for r in by_key.values() if r.derived] == ["brightest", "light", "tnt"]
