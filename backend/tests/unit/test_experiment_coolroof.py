"""A roof cooler than the air against its sources and against the page's sentences: every figure the page states is asserted here."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import white_paint_cooling as engine

pytestmark = pytest.mark.unit

PAGE = engine.Roof()
ORDINARY = replace(PAGE, reflects=0.71, emits=0.91)
BLACK = replace(PAGE, reflects=0.05, emits=0.91)
SIGMA = 5.670374419e-8
#: X. Li and others (arXiv 2011.01161), the barium sulphate film and a commercial white paint in March 2018: the peak sun, W/m², and
#: how far they were from the air's temperature, °C.
LI_SUN, LI_FILM, LI_COMMERCIAL = 907, -4.5, 6.8


def noon(roof: engine.Roof) -> engine.CoolroofFigures:
    return engine.figures(roof, 12)


def apart(roof: engine.Roof, hour: float = 12) -> str:
    """The roof against the air, °C, as the page writes it."""
    return f"{engine.surface_c(roof, hour) - roof.air_c:.1f}"


def test_the_page_s_roof_is_3_9_degrees_cooler_than_the_air_at_noon():
    f = noon(PAGE)
    assert (PAGE.reflects, PAGE.emits, PAGE.noon_w_m2) == (0.981, 0.95, 1000.0)
    assert (PAGE.air_c, PAGE.humidity_pct, PAGE.wind_m_s, PAGE.film) == (30.0, 40.0, 1.0, False)
    assert apart(PAGE) == "-3.9" and f"{f.surface_c:.1f}" == "26.1" and f.sun_w_m2 == 1000.0
    parts = [f"{v:.1f}" for v in (f.absorbed_w_m2, f.sky_w_m2, f.air_w_m2, f.emitted_w_m2)]
    assert parts == ["19.0", "371.5", "41.7", "432.2"]
    assert f"{f.dew_c:.1f}" == "14.9" and f"{100 * f.sky_share:.0f}" == "82"
    assert f"{f.spare_w_m2 + f.absorbed_w_m2:.0f}" == "83"


def test_a_roof_has_to_reflect_91_7_percent_whatever_the_wind():
    least = noon(PAGE).least_reflects
    assert least is not None and f"{100 * least:.1f}" == "91.7"
    for wind in (0.0, 1.0, 8.0):
        for film in (False, True):
            on_the_edge = replace(PAGE, reflects=least, wind_m_s=wind, film=film)
            assert engine.surface_c(on_the_edge, 12) == pytest.approx(30.0, abs=1e-9)
            assert engine.surface_c(replace(on_the_edge, reflects=least + 0.01), 12) < 30
            assert engine.surface_c(replace(on_the_edge, reflects=least - 0.01), 12) > 30
    # At night, and in a sun weaker than what goes out through the window, any roof will do.
    assert engine.figures(PAGE, 0).least_reflects is None
    assert noon(replace(PAGE, noon_w_m2=80.0)).least_reflects is None


def test_ordinary_white_paint_and_a_bare_mirror_get_warmer_than_the_air():
    assert apart(ORDINARY) == "12.4" and f"{noon(ORDINARY).absorbed_w_m2:.0f}" == "290"
    assert apart(BLACK) == "48.1"
    # Both halves are needed: what reflects as well but hardly radiates loses too.
    assert apart(replace(PAGE, emits=0.05)) == "1.3"


def test_damp_air_and_wind_shrink_the_lead_and_the_film_widens_it():
    assert apart(replace(PAGE, humidity_pct=80.0)) == "-2.0"
    assert apart(replace(PAGE, wind_m_s=8.0)) == "-1.9"
    assert apart(replace(PAGE, film=True)) == "-6.2"


def test_at_night_every_roof_is_cooler_than_the_air():
    assert apart(PAGE, 0) == "-5.0"
    for roof in (PAGE, ORDINARY, BLACK, replace(PAGE, air_c=45.0, humidity_pct=100.0, emits=0.05)):
        for hour in (0, 6, 18, 24):
            assert engine.figures(roof, hour).sun_w_m2 == 0
            assert engine.surface_c(roof, hour) < roof.air_c


def test_the_day_is_half_a_sine_from_6_to_18():
    assert engine.figures(PAGE, 9).sun_w_m2 == pytest.approx(1000 * math.sqrt(0.5))
    assert engine.figures(PAGE, 8).sun_w_m2 == pytest.approx(500) == engine.figures(PAGE, 16).sun_w_m2


def test_what_comes_in_goes_out_again():
    for roof in (PAGE, ORDINARY, BLACK, replace(PAGE, film=True)):
        for hour in (0, 8, 12):
            f = engine.figures(roof, hour)
            assert f.absorbed_w_m2 + f.sky_w_m2 + f.air_w_m2 == pytest.approx(f.emitted_w_m2, abs=1e-9)
            assert f.emitted_w_m2 == pytest.approx(roof.emits * SIGMA * (f.surface_c + 273.15) ** 4, rel=1e-9)


def test_the_window_is_never_more_than_open_nor_quite_shut():
    """The chart puts the whole shortfall of the sky into 8 to 13 µm: that must be possible in every weather the page allows."""
    for air in (20.0, 30.0, 45.0):
        for humidity in (20.0, 60.0, 100.0):
            f = noon(replace(PAGE, air_c=air, humidity_pct=humidity))
            assert 0 < f.window_sky < 1 and f.sky_share < 1
            assert 1 - f.window_share * (1 - f.window_sky) == pytest.approx(f.sky_share, rel=1e-12)
    # In saturated air the dew point is the air's own temperature.
    assert noon(replace(PAGE, humidity_pct=100.0)).dew_c == pytest.approx(30.0, abs=1e-9)


def test_the_measured_roofs_lie_on_the_same_sides_of_the_air_as_the_model_s():
    """Li's film reflected 97.6 % and radiated 0.96. Their air's temperature is not printed, so only the sides are compared."""
    film = replace(PAGE, reflects=0.976, emits=0.96, noon_w_m2=float(LI_SUN), humidity_pct=42.0, film=True)
    assert (LI_SUN, LI_FILM, LI_COMMERCIAL) == (907, -4.5, 6.8)
    assert engine.surface_c(film, 12) < film.air_c
    assert engine.surface_c(replace(film, reflects=0.71, emits=0.91), 12) > film.air_c


def test_the_humidities_of_boulder_lie_in_the_middle_of_the_measured_water():
    """Precipitable water in mm from the humidity, as arXiv 2107.04151 (eq. 3) gives it for 1600 m; the pressure there is taken
    as 835 hPa. Measured were 12.5 to 17.0 mm by day and 7.4 to 10.7 at night."""

    def water_mm(humidity_pct: float) -> float:
        return 2.15 * humidity_pct * 3800 * math.exp(17.63 * 20 / (20 + 243.04)) / 83500 - 0.82

    assert f"{water_mm(42):.1f}" == "14.9" and f"{water_mm(27):.1f}" == "9.3"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"reflects": 1.1}, "0 to 1 of the sunlight"),
        ({"emits": 0.0}, "0.05 to 1"),
        ({"noon_w_m2": 1300.0}, "0 to 1200"),
        ({"air_c": 10.0}, "20 to 45"),
        ({"humidity_pct": math.nan}, "20 to 100"),
        ({"wind_m_s": 9.0}, "0 to 8 m/s"),
    ],
)
def test_the_engine_refuses_what_it_is_not_made_for(change: dict[str, float], says: str):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_engine_refuses_an_hour_outside_the_day():
    for hour in (-1.0, 25.0, math.nan):
        with pytest.raises(ValueError, match="hours 0 to 24"):
            engine.surface_c(PAGE, hour)


def test_the_six_checks_hold_and_give_the_figures_their_words_state():
    found = {r.key: r for r in results("coolroof")}
    assert list(found) == ["black", "white", "day", "night", "least", "window"]
    assert [r.derived for r in found.values()] == [False, False, False, False, True, True]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{found['black'].measured:.2f}" == "355.61" and f"{found['white'].measured:.2f}" == "317.76"
    assert f"{found['white'].measured - 310:.1f}" == "7.8"
    assert (
        f"{found['black'].setting['humidity_pct']:.1f}" == "50.9"
        and f"{found['black'].setting['wind_m_s']:.2f}" == "1.48"
    )
    assert [f"{found[k].expected:.0f}" for k in ("day", "night")] == ["60", "98"]
    assert [f"{found[k].measured:.0f}" for k in ("day", "night")] == ["63", "105"]
    assert f"{100 * found['night'].deviation:.0f}" == "7"
    assert f"{found['least'].measured:.1f}" == "91.7" and f"{found['window'].measured:.1f}" == "32.5"
    # The step's own numbers.
    assert f"{noon(PAGE).dew_c:.2f}" == "14.93" and f"{0.727 + 0.0060 * 14.93:.3f}" == "0.817"
    assert f"{SIGMA * 303.15**4:.0f}" == "479" and f"{0.95 * 0.183 * 479:.0f}" == "83"
