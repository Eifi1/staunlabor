"""The fogged glass's engine against what its page states.

Every figure of the page's prose is worked out here: the water air holds at 0 and 21 °C, 3.8 and 15.6 g; the dew points
of 10.2, 15.3, 2.8 and 22.3 °C; the 203 % at the glass; the glasses' 114 s, 1.1 g/m² and 9 mg, and that they are clear
after a good four minutes, after 54 s at 30 % and after almost ten minutes at 70 %; the 25 % from which they fog; the 20 %
that airing leaves and the cellar it makes wet; the mirror at 20 and at 23 °C; the coefficients and the time constants.
"""

import itertools
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import dew_point as engine
from staunlabor.domain.experiments import fogmirror_figures
from tests.unit.written_files import words_of

pytestmark = pytest.mark.unit

#: The page's words, English.
SAID = words_of("en")["experiments"]["fogmirror"]
PAGE = engine.Setup()
SHOWER = replace(PAGE, thing="mirror", room_c=24.0, humidity_pct=90.0, surface_c=20.0)


def at(setup: engine.Setup = PAGE, **changed: float | str) -> engine.FogmirrorFigures:
    return fogmirror_figures(replace(setup, **changed))  # type: ignore[arg-type]


def test_warm_air_holds_four_times_the_water():
    cold, warm = (engine.water_g_kg(t, 100.0) for t in (0.0, 21.0))
    assert (f"{cold:.1f}", f"{warm:.1f}", f"{warm / cold:.0f}") == ("3.8", "15.6", "4")
    assert f"{at().water_g_kg:.1f}" == "7.7"
    assert f"{at(seconds=0.0).at_glass_pct:.0f}" == "203"


def test_the_dew_points_are_the_page_s():
    said = {50.0: "10.2", 70.0: "15.3", 30.0: "2.8"}
    assert {h: f"{at(humidity_pct=h).dew_c:.1f}" for h in said} == said
    assert f"{at(SHOWER).dew_c:.1f}" == "22.3"
    # What the dew point means: air that cold holds just what the room's air has.
    assert engine.water_g_kg(at().dew_c, 100.0) == pytest.approx(at().water_g_kg, rel=1e-12)
    assert at(humidity_pct=100.0).dew_c == PAGE.room_c


def test_the_glasses_fog_until_the_dew_point_and_then_dry():
    shown = at()
    assert shown.peak_s is not None and shown.clear_s is not None
    assert f"{shown.peak_s:.0f}" == "114" and f"{shown.peak_g_m2:.1f}" == "1.1"
    assert at(seconds=shown.peak_s).glass_c == pytest.approx(shown.dew_c, abs=1e-3)
    assert at(seconds=shown.peak_s).film_g_m2 == pytest.approx(shown.peak_g_m2, rel=1e-9)
    # A gram on a square metre is a thousandth of a millimetre of water: 1 g/cm³.
    assert round(shown.peak_g_m2 / 1e6 * 1e3 * 1e3) == 1
    # Two lenses, two sides, 5 cm across.
    assert round(1000 * shown.peak_g_m2 * 4 * math.pi * 0.025**2) == 9
    films = [film for _, _, film in shown.course]
    thickest = films.index(max(films))
    assert films[: thickest + 1] == sorted(films[: thickest + 1])
    assert films[thickest:] == sorted(films[thickest:], reverse=True) and films[-1] == 0
    stages = [at(seconds=s).stage for s in (0.0, 113.0, 115.0, 253.0, 254.0, 14_400.0)]
    assert stages == ["fogging", "fogging", "drying", "drying", "dry", "dry"]


def test_the_water_brings_almost_a_fifth_of_the_heat_at_first():
    glass = engine._glass(PAGE)
    by_water = engine.L_V / 1000 * engine._rates(glass, 0.0)[1]
    by_room = (glass.convection + glass.radiation) * 21
    assert 0.17 < by_water / (by_water + by_room) < 0.2


def test_the_more_humid_the_room_the_longer_the_fog():
    lives = {h: at(humidity_pct=h).clear_s or 0.0 for h in (30.0, 50.0, 70.0)}
    assert round(lives[30.0]) == 54
    assert 4.0 < lives[50.0] / 60 < 4.5
    assert 9.5 <= lives[70.0] / 60 < 10
    # From 25 % on: at 24 % the glasses at 0 °C stay clear.
    assert at(humidity_pct=24.0).stage == "clear" and at(humidity_pct=25.0, seconds=0.0).stage == "fogging"
    # The chart below the play ends at 80 % and 16 minutes.
    assert 14 < (at(humidity_pct=80.0).clear_s or 0.0) / 60 < 16


def test_the_mirror_fogs_at_20_and_not_at_23_degrees():
    assert at(SHOWER, seconds=0.0).stage == "fogging" and at(SHOWER).clear_s is not None
    warm = at(SHOWER, surface_c=23.0)
    assert warm.stage == "clear" and warm.peak_g_m2 == 0 and warm.clear_s is None


def test_airing_dries_in_winter_and_wets_a_cellar_in_summer():
    winter = at()
    assert f"{winter.aired_pct:.0f}" == "20" and winter.airing == "dries"
    aired = at(humidity_pct=winter.aired_pct)
    assert aired.dew_c < 0 and aired.stage == "clear" and aired.airing == "same"
    assert aired.water_g_kg == pytest.approx(winter.outside_g_kg, rel=1e-12)
    cellar = at(room_c=15.0, humidity_pct=70.0, outside_c=28.0, outside_pct=60.0)
    assert cellar.airing == "drips" and cellar.outside_g_kg > engine.water_g_kg(15.0, 100.0)
    assert at(humidity_pct=10.0).airing == "wets"


def test_glasses_from_outside_stay_clear_in_a_room_that_was_aired():
    """The page's button takes the aired humidity down to a tenth, so the dew point is never above the air outside."""
    for outside in (-15.0, -5.0, 0.0, 9.5):
        for pct in (30.0, 80.0, 100.0):
            shown = at(outside_c=outside, outside_pct=pct)
            humidity = max(1.0, math.floor(shown.aired_pct * 10) / 10)
            assert at(humidity_pct=humidity, surface_c=outside).stage == "clear", (outside, pct)


def test_the_coefficients_and_the_time_constants_are_the_page_s():
    by_air = [engine.convection_w_m2k(engine.THINGS[thing][0]) for thing in ("glasses", "mirror")]
    assert [f"{h:.1f}" for h in by_air] == ["5.3", "2.7"]
    assert f"{engine.radiation_w_m2k():.1f}" == "5.4"
    glasses, mirror = engine._glass(PAGE), engine._glass(SHOWER)
    assert (glasses.capacity, mirror.capacity) == (2100, 8400)
    assert (round(glasses.tau_s), round(mirror.tau_s)) == (196, 1035)
    assert engine.LONGEST_S == {"glasses": 3600.0, "mirror": 4 * 3600.0}
    assert engine.STEP_S == {"glasses": 1.0, "mirror": 10.0} and engine.CONVECTION_K == 10


def test_a_dry_glass_nears_the_room_by_an_exponential():
    for setup in (replace(PAGE, humidity_pct=10.0), replace(PAGE, surface_c=30.0)):
        tau = engine._glass(setup).tau_s
        want = setup.room_c + (setup.surface_c - setup.room_c) * math.exp(-100 / tau)
        assert at(setup, seconds=100.0).glass_c == pytest.approx(want, rel=1e-12)


def test_heat_and_water_balance_over_the_whole_run():
    """What the glass has gained is what the room gave it and what the water on it gave off."""
    for setup in (PAGE, SHOWER):
        glass = engine._glass(setup)
        run = engine._run(setup.thing, setup.room_c, setup.humidity_pct, setup.surface_c)
        temps = [t for t, _ in run.wet]
        given = sum((setup.room_c - (a + b) / 2) * run.step_s for a, b in itertools.pairwise(temps))
        gained = (glass.convection + glass.radiation) * given + engine.L_V / 1000 * run.wet[-1][1]
        assert gained == pytest.approx(glass.capacity * (temps[-1] - temps[0]), rel=1e-4)


def test_the_steps_are_fine_enough(monkeypatch: pytest.MonkeyPatch):
    coarse = [at(setup) for setup in (PAGE, SHOWER)]
    engine._run.cache_clear()
    monkeypatch.setattr(engine, "STEP_S", {"glasses": 0.1, "mirror": 1.0})
    fine = [at(setup) for setup in (PAGE, SHOWER)]
    engine._run.cache_clear()
    for a, b in zip(coarse, fine, strict=True):
        assert a.clear_s == pytest.approx(b.clear_s, rel=1e-4)
        assert a.peak_g_m2 == pytest.approx(b.peak_g_m2, rel=1e-4)


@pytest.mark.parametrize("thing", ["glasses", "mirror"])
def test_every_corner_of_the_sliders_gives_a_true_line(thing: str):
    for room in engine.ROOM_C:
        for humidity in (1.0, 50.0, 99.9, 100.0):
            for surface in (-15.0, 0.0, 9.9, 30.0):
                for seconds in (0.0, 600.0, 14_400.0):
                    shown = at(thing=thing, room_c=room, humidity_pct=humidity, surface_c=surface, seconds=seconds)
                    if shown.stage == "clear":
                        assert surface >= shown.dew_c and shown.clear_s is None and shown.film_g_m2 == 0
                    elif shown.stage == "fogging":
                        assert shown.glass_c <= shown.dew_c + 1e-9
                    elif shown.stage == "drying":
                        assert shown.film_g_m2 > 0 and shown.glass_c >= shown.dew_c - 1e-9
                    else:
                        assert shown.film_g_m2 == 0 and shown.clear_s is not None
                    assert shown.end_s <= engine.LONGEST_S[thing] and len(shown.course) == 121
    # Saturated air never lets the glass dry.
    assert at(thing=thing, humidity_pct=100.0, seconds=14_400.0).stage == "fogging"


def test_what_the_engine_refuses():
    for changed, message in (
        ({"thing": "window"}, "glasses or mirror"),
        ({"room_c": 9.0}, "10 to 30"),
        ({"humidity_pct": math.nan}, "1 to 100"),
        ({"surface_c": -16.0}, "-15 to 30"),
        ({"outside_c": 31.0}, "-15 to 30"),
        ({"outside_pct": 29.0}, "30 to 100"),
        ({"seconds": -1.0}, "0 to 14400"),
    ):
        with pytest.raises(ValueError, match=message):
            at(**changed)


def test_the_checks_say_what_their_words_say():
    found = {r.key: r for r in results("fogmirror")}
    assert list(found) == ["warm", "cool", "aired", "warming", "film", "gone"]
    assert f"{found['aired'].expected:.1f}" == "21.0" and f"{3.9 * 273.15 / 293.15:.2f}" == "3.63"
    assert f"{found['warming'].expected:.1f}" == "8.4" and f"{2100 / 10.7238:.1f}" == "195.8"
    assert f"{sum((engine.convection_w_m2k(0.05), engine.radiation_w_m2k())):.2f}" == "10.72"
    assert f"{found['film'].expected:.3f}" == "1.137" and f"{found['gone'].expected:.1f}" == "253.4"


def test_the_page_s_sentences_carry_these_numbers():
    model, sweet, computed = SAID["model"], SAID["sweet"], SAID["computed"]
    for text, numbers in (
        (model["holds_numbers"], ("3.8 g", "15.6 g", "7.7 g", "203 %")),
        (model["dew_numbers"], ("10.2 °C", "15.3 °C", "2.8 °C")),
        (model["warms_numbers"], ("114 seconds", "1.1 g", "9 milligrams")),
        (model["airing_numbers"], ("20 %", "25 %")),
        (sweet["turn"], ("54 seconds", "good 4 minutes", "almost 10")),
        (sweet["mirror"], ("22.3 °C", "20 °C", "23 °C")),
        (computed["plate_numbers"], ("5.3 W", "2.7", "5.4")),
    ):
        for number in numbers:
            assert number in text
