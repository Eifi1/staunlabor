"""Blue stars are the hot ones: the engine against the sources and the words of the page ``starcolour``.

Every figure the page's sentences state is asserted here: the thermometer's 5757 K for the Sun, 13 800 K for Bellatrix and some 450 K
too little for Betelgeuse; the five stars it hits within 3 per cent; what a square metre and the whole of Betelgeuse send; Sirius B's
fortieth and Proxima's light; sixteen times the light at twice the temperature; the words by temperature; and the checks' figures.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import colour
from staunlabor.domain.experiments import star_colour as engine
from staunlabor.domain.experiments.blackbody_glow import Glow
from staunlabor.domain.experiments.blackbody_glow import screen as glow_screen
from staunlabor.domain.experiments.thermal_image import spectral_radiance

pytestmark = pytest.mark.unit


def at(temperature_k: float, radius_sun: float = 1.0) -> engine.StarFigures:
    return engine.figures(engine.Star(temperature_k, radius_sun))


def real(name: str) -> engine.StarFigures:
    star = engine.REAL[name]
    return at(star.temperature_k, star.radius_sun)


def by_colour(name: str) -> float:
    """What the thermometer makes of the measured index, over the measured temperature."""
    return engine.thermometer_k(engine.REAL[name].index) / engine.REAL[name].temperature_k


def test_the_thermometer_gives_the_sun_5757_kelvin():
    assert engine.thermometer_k(0.656) == pytest.approx(5757, abs=0.5)


def test_the_index_is_the_thermometer_read_backwards():
    for kelvin in (2500.0, 4000.0, 5772.0, 10000.0, 30000.0):
        assert engine.thermometer_k(at(kelvin).index) == pytest.approx(kelvin, rel=1e-12)
    # The numbers the equation on the page writes out.
    a, b = engine.FEET
    assert (a * b, a + b, (a + b) / 2) == (pytest.approx(1.054), pytest.approx(2.32), pytest.approx(1.16))


def test_five_stars_from_sirius_to_aldebaran_lie_within_three_per_cent():
    between = [name for name, star in engine.REAL.items() if 3900 <= star.temperature_k <= 9845]
    assert set(between) == {"sirius", "procyon", "sun", "arcturus", "aldebaran"}
    assert all(abs(by_colour(name) - 1) < 0.03 for name in between)


def test_at_the_ends_the_thermometer_misses():
    assert engine.thermometer_k(engine.REAL["bellatrix"].index) == pytest.approx(13_800, abs=50)
    assert engine.REAL["bellatrix"].temperature_k == pytest.approx(22_000, abs=50)
    assert by_colour("bellatrix") == pytest.approx(0.63, abs=0.005)
    assert 3779 - engine.thermometer_k(engine.REAL["betelgeuse"].index) == pytest.approx(450, abs=5)
    assert by_colour("betelgeuse") == pytest.approx(0.88, abs=0.005)
    # In hot stars the index hardly changes: twice as hot, from 15 000 K on, is less than from 5000 to 6000 K.
    assert at(15000).index - at(30000).index < at(5000).index - at(6000).index


def test_blue_grows_with_the_heat():
    kelvins = [2500, 3000, 4000, 5772, 8000, 12000, 20000, 30000]
    shares = [at(kelvin).blue_sun for kelvin in kelvins]
    assert shares == sorted(shares) and at(5772).blue_sun == pytest.approx(1)
    assert len(colour.WAVELENGTHS_NM) == 81
    # And blue faster than red: 450 against 650 nm.
    ratio = [spectral_radiance(450e-9, kelvin) / spectral_radiance(650e-9, kelvin) for kelvin in kelvins]
    assert ratio == sorted(ratio)
    # One magnitude of the index is a factor of 10^0.4.
    one, two = at(4000), at(9000)
    assert two.blue_sun / one.blue_sun == pytest.approx(10 ** (0.4 * (one.index - two.index)))


def test_the_words_follow_wikipedias_classes():
    words = {name: real(name).word for name in engine.REAL}
    assert words["betelgeuse"] == words["proxima"] == "red"
    assert words["arcturus"] == words["aldebaran"] == "orange"
    assert (words["sun"], words["procyon"], words["sirius"]) == ("yellowish", "white", "bluish")
    assert words["rigel"] == words["bellatrix"] == words["sirius_b"] == "deep"
    for word, from_k in engine.WORD_FROM_K[:-1]:
        assert at(from_k).word == word != at(from_k - 1e-6).word
    assert at(2500).word == "red" and at(6000).word == at(7000).word == "white"


def test_no_star_is_a_pure_blue():
    """Red and green are always there too: at 30 000 K red still has more than half of blue on the screen."""
    for kelvin in (10000, 30000):
        red, green, blue = at(kelvin).screen
        assert blue == pytest.approx(1) and 0.6 < red < green < blue
    red, green, blue = at(2500).screen
    assert red == pytest.approx(1) and red > green > blue


def test_the_colour_is_the_one_of_the_page_glow():
    for kelvin in (3000.0, 5772.0, 15000.0):
        assert at(kelvin).screen == pytest.approx(glow_screen(Glow(kelvin)), rel=1e-9)


def test_a_square_metre_sends_sixteen_times_as_much_at_twice_the_temperature():
    assert at(8000).surface_sun / at(4000).surface_sun == pytest.approx(16)
    assert at(5772).surface_sun == at(5772).luminosity_sun == 1


def test_betelgeuse_is_bright_because_it_is_large():
    red = real("betelgeuse")
    assert engine.REAL["betelgeuse"].radius_sun == 640
    assert red.surface_sun == pytest.approx(0.18, abs=0.005)
    assert red.luminosity_sun == pytest.approx(75_000, rel=0.01)
    # The box's own range.
    assert 65_000 < red.luminosity_sun < 87_100


def test_sirius_b_is_hot_and_faint_and_proxima_cool_and_faint():
    dwarf, cool = engine.REAL["sirius_b"], engine.REAL["proxima"]
    assert dwarf.temperature_k > engine.REAL["bellatrix"].temperature_k
    assert 1 / real("sirius_b").luminosity_sun == pytest.approx(40, abs=1)
    assert dwarf.radius_sun < 0.01
    assert cool.luminosity_sun == pytest.approx(0.0016, abs=5e-5)
    assert abs(cool.temperature_k - engine.REAL["betelgeuse"].temperature_k) < 1000


def test_the_tiles_index_is_the_formulas_and_not_the_stars():
    """Why the page puts the measured index under the tile: for five stars the two differ by a tenth or more."""
    apart = {name for name, star in engine.REAL.items() if abs(real(name).index - star.index) >= 0.095}
    assert apart == {"bellatrix", "sirius_b", "rigel", "betelgeuse", "proxima"}


def test_size_and_temperature_agree_with_the_boxes_light():
    """No test of nature, the temperature being defined through the light. Within the boxes' margins or near them: Arcturus is the furthest off, 15 per cent."""
    off = {name: real(name).luminosity_sun / star.luminosity_sun - 1 for name, star in engine.REAL.items()}
    assert max(abs(share) for share in off.values()) < 0.16
    assert all(abs(off[name]) < 0.01 for name in ("sirius", "sirius_b", "procyon", "sun"))


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"temperature_k": 2499.0}, "temperature"),
        ({"temperature_k": 30001.0}, "temperature"),
        ({"temperature_k": math.nan}, "temperature"),
        ({"radius_sun": 0.004}, "radius"),
        ({"radius_sun": 1001.0}, "radius"),
    ],
)
def test_a_star_outside_the_bounds_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Star(**change)


def test_the_checks_agree():
    found = {result.key: result for result in results("starcolour")}
    assert set(found) == {"thermometer", "index", "sirius", "dwarf", "wien", "surface"}
    assert found["thermometer"].measured == pytest.approx(5757, abs=0.5)
    assert found["index"].measured == pytest.approx(0.459, abs=5e-4)
    assert found["sirius"].measured == pytest.approx(24.88, abs=0.005)
    assert found["dwarf"].measured == pytest.approx(0.02447, abs=5e-6)
    assert found["wien"].measured == pytest.approx(767, abs=0.5)
    # Beyond the red one still sees, which ends at 750 nm.
    assert found["wien"].measured > 750
    assert found["surface"].measured == pytest.approx(0.184, abs=5e-4)
    # The words' margin: 0.005 of the Sun's index are some 18 K.
    assert engine.thermometer_k(0.651) - engine.thermometer_k(0.656) == pytest.approx(18, abs=0.5)
    assert [key for key, result in found.items() if result.derived] == ["surface"]
    for result in found.values():
        assert abs(result.measured / result.expected - 1) <= result.tolerance, result.key
