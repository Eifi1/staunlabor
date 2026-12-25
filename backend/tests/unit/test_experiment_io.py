"""The kneaded moon's engine against the physics its page states.

Every figure in the page's sentences is asserted here. Beside them the model itself: the 21 parts of the heat added up over
the sphere, the ellipse's fading stepped by hand, the uniform ball's 5/3; the refusals; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import io_figures, io_place, io_tide, io_tides

pytestmark = pytest.mark.unit

Moon = io_tides.Moon
IO = Moon()
E = IO.eccentricity


def two(value: float) -> str:
    """Two digits that count, as the prose rounds."""
    return f"{value:.2g}"


def test_io_goes_round_in_42_hours_and_comes_3500_km_nearer_and_farther():
    f = io_figures(IO)
    assert f"{f.lap_h:.1f}" == "42.5" and two(f.swing_km) == "3.5e+03"
    assert f"{100 * f.swing_km / IO.distance_km:.1f}" == "0.8"
    near, far = io_tide(IO, E, 0.0), io_tide(IO, E, 0.5)
    assert far.distance_km - near.distance_km == pytest.approx(f.swing_km)


def test_the_bulge_rises_and_falls_by_16_m_and_sways_by_half_a_degree():
    f = io_figures(IO)
    assert f"{f.rise_m:.0f}" == "16"
    near, far = io_tide(IO, E, 0.0), io_tide(IO, E, 0.5)
    assert near.lift_m - far.lift_m == pytest.approx(f.rise_m)
    # Juno's 0.125 ± 0.047 leaves 10 to 22 m.
    spread = [f.rise_m * (0.125 + off) / io_tides.K2 for off in (-0.047, 0.047)]
    assert [f"{m:.0f}" for m in spread] == ["10", "22"]
    # Wikipedia, "Io (moon)": "could be as much as 100 m"; more than this softness gives, less than a liquid Io's.
    said_m, liquid = 100, 2.5 * f.rise_m / (5 / 3 * io_tides.K2)
    assert max(spread) < said_m < liquid
    sway = max(abs(io_tide(IO, E, i / 200).sway_deg) for i in range(201))
    assert f"{sway:.2f}" == "0.47" and sway == pytest.approx(math.degrees(2 * E), rel=1e-3)


def test_a_uniform_ball_s_bulge_is_five_thirds_of_its_pull():
    """The potential at the pole of a layer h·P₂ on a ball of radius and density 1, over the pull at its surface: k = 3h/5.
    With s the distance from the pole to a ring of the layer, x = 1 − s²/2 and dS = 2π·s·ds."""
    steps = 2000
    potential = 0.0
    for i in range(steps):
        s = 2 * (i + 0.5) / steps
        x = 1 - s * s / 2
        potential += 2 * math.pi * (1.5 * x * x - 0.5) * 2 / steps
    assert potential / (4 * math.pi / 3) == pytest.approx(3 / 5, rel=1e-5)


def test_the_heat_is_68_terawatts_18_times_the_earth_s_per_square_metre():
    f = io_figures(IO)
    assert f"{f.heat_tw:.0f}" == "68" and f"{f.flux_w_m2:.1f}" == "1.6" and f"{f.earths:.0f}" == "18"
    # The Earth's: 47 TW through its surface.
    assert 47e12 / (4 * math.pi * 6.371e6**2) == pytest.approx(io_tides.EARTH_W_M2, rel=0.01)
    # Measured, 65 to 125 TW: 1.6 to 3.0 W/m².
    area = 4 * math.pi * (io_tides.IO_KM * 1000) ** 2
    assert [f"{tw * 1e12 / area:.1f}" for tw in (65, 125)] == ["1.6", "3.0"]


def test_juno_s_uncertainty_leaves_half_to_one_and_a_half_times_the_heat():
    low, high = (io_figures(Moon(loss=0.0109 + off)).heat_tw for off in (-0.0054, 0.0054))
    assert f"{low:.0f}" == "34" and f"{high:.0f}" == "101"


def test_on_a_circle_the_bulge_stands_still_and_there_is_no_heat():
    f = io_figures(Moon(eccentricity=0.0))
    assert f.heat_tw == 0 and f.rise_m == 0 and f.swing_km == 0
    for lap in (0.0, 0.2, 0.5, 0.9):
        t = io_tide(IO, 0.0, lap)
        assert t.lift_m == pytest.approx(0, abs=1e-9) and t.sway_deg == pytest.approx(0, abs=1e-9)


def test_twice_the_eccentricity_is_four_times_the_heat():
    assert io_figures(Moon(eccentricity=2 * E)).heat_tw == pytest.approx(4 * io_figures(IO).heat_tw)


def test_at_europa_s_distance_a_quarter_of_the_tide_and_a_thirtieth_of_the_heat():
    here, there = io_figures(IO), io_figures(Moon(distance_km=io_tides.PLACES_KM["europa"]))
    assert f"{there.rise_m / here.rise_m:.2f}" == "0.25"
    assert 30 < here.heat_tw / there.heat_tw < 35 and f"{there.heat_tw:.1f}" == "2.1"
    assert f"{there.earths:.1f}" == "0.5"
    # Seven and a half powers of the distance.
    assert here.heat_tw / there.heat_tw == pytest.approx((671.1 / 421.8) ** 7.5)


def test_without_the_neighbours_the_ellipse_fades_in_some_200_000_years():
    f = io_figures(IO)
    assert two(f.fade_years) == "2.1e+05"
    # Half the heat is gone after 73 000 years, and at the end of the page's time next to all of it.
    half = io_figures(IO, math.log(2) / 2)
    assert half.heat_tw == pytest.approx(f.heat_tw / 2) and two(half.years) == "7.3e+04"
    end = io_figures(IO, 5.0)
    assert end.heat_tw / f.heat_tw < 1e-4 and two(end.years) == "1.1e+06"
    # After one fading time 37 % of the ellipse is left and 14 % of the heat.
    once = io_figures(IO, 1.0)
    assert f"{100 * once.eccentricity / E:.0f}" == "37" and f"{100 * once.heat_tw / f.heat_tw:.0f}" == "14"


def test_the_ellipse_holds_the_heat_of_some_100_000_years():
    lost = io_tides.G * io_tides.JUPITER_KG * io_tides.IO_KG * E**2 / (2 * IO.distance_km * 1000)
    years = lost / (io_figures(IO).heat_tw * 1e12) / (365.25 * 86_400)
    assert two(years) == "1.1e+05" and years == pytest.approx(io_figures(IO).fade_years / 2)


def test_the_fading_is_what_the_heat_takes_from_the_orbit_step_by_step():
    """The orbit's energy falls by the heat, its angular momentum stays: the ellipse after one fading time."""
    g = io_tides
    pull = g.G * g.JUPITER_KG * g.IO_KG
    a0, tau = IO.distance_km * 1000, io_figures(IO).fade_years * 365.25 * 86_400
    round_a = a0 * (1 - E**2)
    energy, steps = -pull / (2 * a0), 20_000
    e = E
    for _ in range(steps):
        energy -= g.heat_w(IO, e) * tau / steps
        e = math.sqrt(max(0.0, 1 - round_a * -2 * energy / pull))
    assert e == pytest.approx(io_figures(IO, 1.0).eccentricity, rel=1e-3)


def test_nine_parts_of_the_heat_come_from_the_stretching_and_twelve_from_the_swaying():
    """The changing potential on the sphere, x towards Jupiter, y along the path: 3e·P₂(x) and 3·2e·xy, squared."""
    steps = 200
    stretch = sway = 0.0
    for i in range(steps):
        z = -1 + (2 * i + 1) / steps
        for j in range(steps):
            turn = 2 * math.pi * j / steps
            x, y = math.sqrt(1 - z * z) * math.cos(turn), math.sqrt(1 - z * z) * math.sin(turn)
            stretch += (3 * (1.5 * x * x - 0.5)) ** 2 / steps**2
            sway += (3 * 2 * x * y) ** 2 / steps**2
    assert stretch == pytest.approx(9 / 5, rel=1e-3) and sway == pytest.approx(12 / 5, rel=1e-3)
    # The work of a layer that lags: 5·n·(k₂/Q)/(8πG·R) times the squared potential over the surface.
    g = io_tides
    r, a = g.IO_KM * 1000, IO.distance_km * 1000
    n = 2 * math.pi / (io_figures(IO).lap_h * 3600)
    squared = (g.G * g.JUPITER_KG * r**2 / a**3 * E) ** 2 * (stretch + sway) * 4 * math.pi * r**2
    assert 5 * n * IO.loss / (8 * math.pi * g.G * r) * squared == pytest.approx(g.heat_w(IO, E), rel=1e-3)


def test_place_runs_round_the_ellipse_faster_near_jupiter():
    assert io_place(0.3, 0.0) == pytest.approx((0.7, 0.0))
    assert io_place(0.3, 0.5)[0] == pytest.approx(1.3)
    # A quarter of the lap brings it past a quarter of the way round, and the second half mirrors the first.
    assert io_place(0.3, 0.25)[1] > math.pi / 2
    assert io_place(0.3, 0.75)[1] == pytest.approx(-io_place(0.3, 0.25)[1])


def test_the_neighbours_go_round_once_to_io_s_two_and_four_laps():
    laps = {key: io_figures(Moon(distance_km=km)).lap_h for key, km in io_tides.PLACES_KM.items()}
    assert laps["europa"] / laps["io"] == pytest.approx(2, rel=0.01)
    assert laps["ganymede"] / laps["io"] == pytest.approx(4, rel=0.015)


def test_it_refuses_what_is_no_such_moon():
    for change in ({"distance_km": 1.0}, {"eccentricity": -0.1}, {"eccentricity": 0.021}, {"loss": math.nan}):
        with pytest.raises(ValueError, match=r"the (distance|eccentricity|loss) is"):
            Moon(**change)
    for lives in (-1.0, 5.1, math.inf):
        with pytest.raises(ValueError, match="fading times"):
            io_figures(IO, lives)


def test_the_checks_hold_and_print_the_figures_their_words_state():
    checks = {r.key: r for r in results("io")}
    assert list(checks) == ["lap", "swing", "measured", "other_form", "quarter", "lasts"]
    for r in checks.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{checks['lap'].measured:.2f}" == "42.48"
    assert f"{checks['swing'].measured:.0f}" == "3459"
    assert 65 < checks["measured"].measured < 125
    assert f"{checks['other_form'].expected:.1f}" == "67.8"
    assert f"{checks['lasts'].expected / 1000:.0f}" == "211"
    # The step of the last one: 2.25e26 J given off, 67.7 TW, 3.33e12 s, doubled.
    pull = io_tides.G * io_tides.JUPITER_KG * io_tides.IO_KG
    lost = pull * E**2 / (2 * IO.distance_km * 1000)
    assert f"{lost:.2e}" == "2.25e+26" and f"{lost / 67.68e12:.2e}" == "3.33e+12"
