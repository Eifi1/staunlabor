"""The indigo vat's engine against its sources and the figures its page states.

Every figure in the page's sentences is asserted here, and that the German sentence has it: how long the air takes, for a thin
ring and right through; what eight short dips bring and what four long ones; the white that wear lays bare; the air a gram of
dye needs; the sources' own readings; the way from yellow by green to blue; the refusals; and the checks.
"""

from __future__ import annotations

import colorsys
import itertools
import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import indigo_figures as figures
from staunlabor.domain.experiments import indigo_moment as moment
from staunlabor.domain.experiments import indigo_vat as engine

pytestmark = pytest.mark.unit

PAGE = engine.Vat()
WORDS = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/indigo/de-CH.json"

#: The fabric's L*, a* and b* after one to four baths (Shin, Cho and Yoo 2010, Table 2).
FABRIC = ((46.39, -4.05, -21.91), (43.38, -3.96, -20.87), (41.08, -4.07, -20.22), (40.73, -3.99, -19.97))
#: Readings the page quotes and does not compute: Wikipedia, "Indigo dye" (3 to 12 g), US patents 5 337 586 and 10 619 292.
QUOTED = {
    "model.reaction": ("3 bis 12 g",),
    "model.minute": ("rund 60 s",),
    "computed.source": ("65 bis 75 %",),
    "sweet.long": ("acht Bädern", "bis zu 35 m Garn", "bis zu 280 m"),
}


def said(key: str) -> str:
    """The page's German sentence, its spaces plain."""
    text = json.loads(WORDS.read_text(encoding="utf-8"))["experiments"]["indigo"]
    for part in key.split("."):
        text = text[part]
    return str(text).replace("\u00a0", " ")


def hue(rgb: tuple[float, float, float]) -> float:
    return colorsys.rgb_to_hsv(*rgb)[0] * 360


def test_a_dip_turns_blue_in_54_seconds_and_almost_half_of_it_in_ten():
    assert f"{figures(PAGE).blue_s:.0f}" == "54"
    assert 0.45 < moment(PAGE, 20.0).turned < 0.5
    thin, through = (figures(replace(PAGE, ring_um=ring)).blue_s for ring in (40.0, 200.0))
    assert f"{thin:.0f}" == "10" and f"{through:.0f}" == "133"
    for words in ("2 g Indigo je Liter und 100 µm", "54 s", "Nach 10 s ist schon knapp die Hälfte", "40 µm", "133 s"):
        assert words in said("model.minute")


def test_the_time_is_the_one_that_small_steps_of_diffusion_give():
    # A border in steps: oxygen flows through the blue ring as between two cylinders and turns the dye it meets.
    radius, dye = engine.YARN_UM * 1e-6, 2000 / engine.INDIGO_G_MOL
    oxygen = engine.OXYGEN_MOL_M3_ATM * engine.OXYGEN_SHARE
    steps, seconds = 20_000, 0.0
    for k in range(steps):
        r = radius - (k + 0.5) / steps * 100e-6
        flow = 2 * math.pi * engine.OXYGEN_M2_S * oxygen / math.log(radius / r)
        seconds += 2 * math.pi * r * (100e-6 / steps) * dye / flow
    assert seconds == pytest.approx(figures(PAGE).blue_s, rel=1e-6)


def test_the_border_slows_down_and_reaches_the_rings_inner_edge():
    fronts = [moment(PAGE, 10.0 + 5 * k).front_um for k in range(11)]
    steps = [b - a for a, b in itertools.pairwise(fronts)]
    assert steps == sorted(steps, reverse=True) and fronts[0] == 0
    assert moment(PAGE, 69.0).front_um == pytest.approx(PAGE.ring_um)


def test_eight_short_dips_bring_eight_times_the_dye_almost_and_four_long_ones_hardly_more_than_one():
    def times(dips: int, dip_s: float) -> float:
        found = figures(engine.Vat(dips=dips, dip_s=dip_s))
        return found.shade / found.shade_once

    assert f"{times(8, 10.0):.1f}" == "7.8" and f"{times(4, 1800.0):.2f}" == "1.39" and times(12, 1800.0) < 1.4
    assert f"{engine.LONG_DIPS[3] / engine.LONG_DIPS[0]:.2f}" == "1.36"
    for words in ("1.36-mal", "1.39", "7.8-Fache"):
        assert words in said("model.measured")
    # The second reading is the one met worst.
    off = [times(n + 1, 1800.0) / (shade / engine.LONG_DIPS[0]) - 1 for n, shade in enumerate(engine.LONG_DIPS)]
    assert max(off) == off[1] and f"{off[1]:.0%}" == "8%"


def test_the_loss_is_the_one_that_fits_the_four_long_baths_best():
    def miss(loss_s: float) -> float:
        kept = math.exp(-1800 / loss_s)
        sums = [sum(kept**k for k in range(n)) for n in (1, 2, 3, 4)]
        first = sum(s * y for s, y in zip(sums, engine.LONG_DIPS, strict=True)) / sum(s * s for s in sums)
        return sum((first * s - y) ** 2 for s, y in zip(sums, engine.LONG_DIPS, strict=True))

    assert miss(engine.LOSS_S) < min(miss(engine.LOSS_S - 20), miss(engine.LOSS_S + 20))
    assert f"{engine.LOSS_S / 60:.0f}" == "24" and "rund 24 Minuten" in said("computed.loss")
    assert f"{math.exp(-1):.0%}" == "37%"


def test_the_blue_is_the_fabrics_within_two_units_of_lab():
    lamp = engine.colour.lamp(engine.DAYLIGHT_K)
    white = engine.colour.tristimulus(lamp)
    for shade, (light, a, b) in zip(engine.LONG_DIPS, FABRIC, strict=True):
        back = engine._factors(shade / engine.SHADE_KG_G, 0.0)
        # K/S at 660 nm is the measured one.
        r = back[engine.colour.WAVELENGTHS_NM.index(660)]
        assert (1 - r) ** 2 / (2 * r) == pytest.approx(shade)
        lit = engine.colour.tristimulus([s * f for s, f in zip(lamp, back, strict=True)])
        x, y, z = ((v / w) ** (1 / 3) for v, w in zip(lit, white, strict=True))
        assert math.dist((116 * y - 16, 500 * (x - y), 200 * (y - z)), (light, a, b)) < 2


def test_the_yarn_goes_from_yellow_by_green_to_blue():
    wet, soon, dry = (moment(PAGE, t).colour for t in (5.0, 12.0, 69.0))
    assert 45 < hue(wet) < 65 and 75 < hue(soon) < 170 and 190 < hue(dry) < 220
    assert [moment(PAGE, t).phase for t in (0.0, 9.9, 10.0, 69.9, 70.0, 559.9, 560.0)] == [
        *("dip", "dip", "air", "air", "dip", "air", "done"),
    ]


def test_the_first_dip_darkens_the_most():
    lights = [100.0, *(figures(replace(PAGE, dips=n)).lightness for n in range(1, 13))]
    falls = [a - b for a, b in itertools.pairwise(lights)]
    assert falls == sorted(falls, reverse=True) and min(falls) > 0
    assert figures(PAGE).lightness == pytest.approx(32.4, abs=0.05)


def test_the_moments_end_where_the_figures_do():
    for vat in (PAGE, replace(PAGE, air_s=10.0), engine.Vat(3, 600.0, 30.0, 4.0, 150.0)):
        last = moment(vat, 1e6)
        assert last.blue_g_kg == figures(vat).dye_g_kg and last.colour == figures(vat).colour
        # Nothing but the washing out of the yellow happens in the last instant.
        before = moment(vat, vat.dips * (vat.dip_s + vat.air_s) - 1e-6)
        assert before.blue_g_kg == pytest.approx(last.blue_g_kg, rel=1e-6)
        assert before.yellow_g_kg == pytest.approx((1 - figures(vat).turned) * 0.7 * vat.bath_g_l, abs=1e-6)


def test_too_short_an_air_loses_dye_and_a_deeper_ring_needs_longer():
    short = figures(replace(PAGE, air_s=10.0))
    assert short.turned < 0.5 and short.dye_g_kg == pytest.approx(short.turned * figures(PAGE).dye_g_kg)
    assert figures(replace(PAGE, bath_g_l=4.0)).blue_s == pytest.approx(2 * figures(PAGE).blue_s)


def test_wear_shows_nothing_at_100_micrometres_and_22_per_cent_white_at_110():
    bare = {w: figures(replace(PAGE, wear_um=w)).bare for w in (99.0, 100.0, 110.0, 200.0)}
    assert bare[99.0] == bare[100.0] == 0 and f"{bare[110.0]:.0%}" == "22%" and bare[200.0] == 0.5
    assert "100 µm Abrieb noch nichts, 110 µm schon 22 % Weiss" in said("computed.bare")
    # A thread dyed right through stays blue, however much is worn off.
    through = figures(engine.Vat(ring_um=200.0, wear_um=200.0))
    assert through.bare == 0 and through.worn_colour == through.colour


def test_a_gram_of_indigo_needs_the_oxygen_of_045_litres_of_air():
    found = figures(PAGE)
    assert f"{found.air_l_kg / (8 * 0.7 * 2):.2f}" == "0.45" and "0.45 Litern Luft" in said("model.reaction")
    assert found.minutes == pytest.approx(8 * 70 / 60) and found.air_total_s == 480


def test_the_sentences_have_the_models_own_numbers():
    assert engine.PICKUP_L_KG == 0.7 and "0.7 Liter" in said("computed.source")
    assert engine.BLUE_NM == 660 and "660 nm" in said("computed.bands")
    assert engine.YELLOW_NM == 407 and "407 nm" in said("computed.bands")
    assert 2 * engine.YARN_UM == 400 and "400 µm dick" in said("play.ring_hint")
    for key, words in QUOTED.items():
        for word in words:
            assert word in said(key)


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"dips": 0}, "1 to 12 times"),
        ({"dips": 13}, "1 to 12 times"),
        ({"dips": 2.0}, "1 to 12 times"),
        ({"dips": True}, "1 to 12 times"),
        ({"dip_s": 4.0}, "5 to 1800 s"),
        ({"dip_s": math.nan}, "5 to 1800 s"),
        ({"air_s": 0.0}, "1 to 180 s"),
        ({"bath_g_l": 5.1}, "0.5 to 5 g"),
        ({"ring_um": 201.0}, "20 to 200 µm deep"),
        ({"wear_um": -1.0}, "0 to 200 µm are rubbed off"),
    ],
)
def test_what_no_vat_does_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Vat(**change)


@pytest.mark.parametrize("seconds", [-1.0, math.nan, math.inf])
def test_the_clock_starts_at_naught(seconds):
    with pytest.raises(ValueError, match="starts at 0"):
        moment(PAGE, seconds)


def test_the_checks_hold():
    found = {r.key: r for r in results("indigo")}
    assert list(found) == ["long_dips", "lightness", "minute", "metres", "bare", "air"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert {key for key, result in found.items() if result.derived} == {"bare", "air"}
