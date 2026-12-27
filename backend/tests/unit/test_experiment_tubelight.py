"""The engine of the tube that shines unseen against the physics its page states.

Every figure in the page's sentences is asserted here: the quanta of 4.89 and 6.72 eV and the visible ones of 2.25 on average; 79
of 100 quanta that leave as light, one for one; where the power ends, 29 % light, 52 % heat in the coat, 17 % in the gas; the
bare tube's 3 %; the best thickness and what more or less of it costs; what a red, a green and a blue powder give; the measured
tube the model outshines by 16 %. The assumed shares, the sums, the refusals, and the checks with what their sources say.
"""

from __future__ import annotations

import itertools
import math
from collections import Counter
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks import tubelight as checks
from staunlabor.domain.experiments import colour, tubelight_fate, tubelight_figures
from staunlabor.domain.experiments import fluorescent_tube as engine

pytestmark = pytest.mark.unit

PAGE = engine.Tube()
SHOWN = tubelight_figures(PAGE)
WHITES = ("warm", "neutral", "cool")


def _percent(share: float) -> str:
    return f"{100 * share:.0f}"


def test_the_page_starts_with_a_neutral_tube_of_40_watts_and_four_layers():
    assert (PAGE.coat, PAGE.layers, PAGE.power_w) == ("neutral", 4.0, 40.0)


def test_the_shares_the_page_takes_from_the_review_and_the_ones_it_chose():
    assert [share for _, share in engine.UV] == [2 / 3, 0.15] and engine.OWN_SHARE == 0.01
    assert engine.YIELD == 0.87 and engine.BULB_LM_W == 15.0
    assert engine.ALONE_NM == {"red": 611.0, "green": 543.0, "blue": 450.0}
    # "Only a few percent" of the lamp's light is mercury's own.
    own = tubelight_figures(replace(PAGE, layers=0.0)).lumens * engine.passed(PAGE.layers)
    assert 0.02 < own / SHOWN.lumens < 0.05


def test_the_quanta_have_the_energies_the_page_states():
    assert [f"{engine.quantum_ev(nm):.2f}" for nm, _ in engine.UV] == ["4.89", "6.72"]
    assert (f"{SHOWN.uv_ev:.2f}", f"{SHOWN.visible_ev:.2f}") == ("5.14", "2.25")
    assert [f"{engine.quantum_ev(nm):.2f}" for nm in engine.ALONE_NM.values()] == ["2.03", "2.28", "2.76"]
    # Of a 254 nm quantum the neutral white keeps less than half.
    assert SHOWN.visible_ev / engine.quantum_ev(253.7) == pytest.approx(0.46, abs=0.005)
    # Two visible quanta would fit into one.
    assert 2 * SHOWN.visible_ev < engine.quantum_ev(253.7)


def test_79_of_100_quanta_leave_as_light_and_the_power_ends_as_the_page_says():
    assert _percent(SHOWN.quanta_out) == "79"
    assert [_percent(s) for s in (SHOWN.light, SHOWN.coat_heat, SHOWN.gas_heat)] == ["29", "52", "17"]
    assert f"{100 * SHOWN.glass:.1f}" == "1.5"


def test_a_white_tubes_quantum_keeps_less_than_half_and_a_good_half_of_the_power_warms_the_powder():
    for coat in WHITES:
        f = tubelight_figures(replace(PAGE, coat=coat))
        assert f.visible_ev / f.uv_ev < 0.5 < f.coat_heat < 0.53
    # Not so the blue powder's quantum alone, so the page speaks of the white tube.
    blue = tubelight_figures(replace(PAGE, coat="blue"))
    assert blue.visible_ev / blue.uv_ev > 0.5 > blue.coat_heat


def test_the_bare_tube_gives_3_percent_of_the_light_and_loses_the_ultraviolet_in_the_glass():
    bare = tubelight_figures(replace(PAGE, layers=0.0))
    assert _percent(bare.lumens / SHOWN.lumens) == "3" and f"{bare.lumens:.0f}" == "137"
    assert bare.quanta_out == 0 and bare.coat_heat == pytest.approx(0) and _percent(bare.glass) == "82"
    # Its own light is blue and green, no red.
    assert bare.rgb[0] == 0 and bare.rgb[2] == pytest.approx(1)


def test_thinner_misses_ultraviolet_and_thicker_swallows_light():
    one, twelve = (tubelight_figures(replace(PAGE, layers=n)) for n in (1.0, 12.0))
    assert _percent(1 - engine.caught(1.0)) == "37" and _percent(1 - engine.caught(4.0)) == "2"
    assert _percent(engine.passed(12.0)) == "80" and _percent(engine.passed(4.0)) == "93"
    assert _percent(one.lumens / SHOWN.lumens) == "69" and _percent(twelve.lumens / SHOWN.lumens) == "88"
    assert f"{100 * engine.BACK_PER_LAYER:.1f}" == "1.9"
    light = [(1 - math.exp(-k / 100)) * engine.passed(k / 100) for k in range(1201)]
    assert light.index(max(light)) == 400


def test_the_model_outshines_the_measured_tube_by_16_percent():
    assert _percent(SHOWN.lumens / 3400 - 1) == "16" and f"{SHOWN.lumens:.0f}" == "3941"
    assert f"{SHOWN.lumens_w:.0f}" == "99" and f"{SHOWN.bulb_w:.0f}" == "263"


def test_a_powder_alone_gives_as_many_quanta_but_the_eye_sees_them_differently():
    red, green, blue = (tubelight_figures(replace(PAGE, coat=c)) for c in ("red", "green", "blue"))
    assert red.quanta_out == green.quanta_out == blue.quanta_out == SHOWN.quanta_out
    assert [f"{f.lumens:.0f}" for f in (red, green, blue)] == ["3549", "7738", "487"]
    assert [round(f.lumens, -2) for f in (red, green, blue)] == [3500, 7700, 500]
    # The blue one keeps the most energy all the same.
    assert blue.light > green.light > red.light


def test_the_white_tables_are_the_cie_s():
    """The checksums the CIE prints with its table, the sums of the columns FL10, FL11 and FL12; and one of its rows."""
    sums = {name: sum(row) for name, row in engine.WHITE.items()}
    assert sums == pytest.approx({"cool": 615.56, "neutral": 594.08, "warm": 566.76})
    at = colour.WAVELENGTHS_NM.index(445)
    assert [engine.WHITE[name][at] for name in ("cool", "neutral", "warm")] == [10.40, 6.95, 2.65]
    warmth = [tubelight_figures(replace(PAGE, coat=c)).visible_ev for c in WHITES]
    assert warmth == sorted(warmth)


def test_a_spectrum_shares_out_all_its_quanta_and_the_power_is_shared_out_whole():
    for coat, layers in itertools.product(engine.COATS, (0.0, 0.5, 4.0, 12.0)):
        tube = replace(PAGE, coat=coat, layers=layers)
        f = tubelight_figures(tube)
        assert sum(part for _, part in engine.spectrum(coat)) == pytest.approx(1)
        assert f.light + f.coat_heat + f.glass + f.gas_heat == pytest.approx(1)
        assert min(f.light, f.glass, f.gas_heat) >= 0 and f.coat_heat >= -1e-12
        assert max(f.rgb) == pytest.approx(1) and min(f.rgb) >= 0


def test_the_light_goes_with_the_power():
    ends = [tubelight_figures(replace(PAGE, power_w=w)) for w in engine.POWER_W]
    assert ends[1].lumens / ends[0].lumens == pytest.approx(6) and ends[0].lumens_w == pytest.approx(ends[1].lumens_w)


def test_the_drawn_quanta_go_the_ways_the_figures_count():
    tube = replace(PAGE, layers=1.0)
    side = 200
    draws = [((i + 0.5) / side, (k + 0.5) / side) for i in range(side) for k in range(side)]
    counted = Counter(tubelight_fate(tube, draw) for draw in draws)
    share = {name: count / side**2 for name, count in counted.items()}
    f = tubelight_figures(tube)
    assert share["red"] + share["green"] + share["blue"] == pytest.approx(f.quanta_out, abs=0.005)
    assert share["glass"] == pytest.approx(math.exp(-1), abs=0.005)
    assert share["none"] == pytest.approx(engine.caught(1.0) * 0.13, abs=0.005)
    assert share["red"] > share["green"] > share["blue"]
    for coat in ("red", "green", "blue"):
        assert tubelight_fate(replace(PAGE, coat=coat), (0.1, 0.999)) == coat
        assert tubelight_fate(replace(PAGE, coat=coat), (0.1, 0.0)) == coat
    assert tubelight_fate(replace(PAGE, layers=0.0), (0.0, 0.5)) == "glass"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"coat": "pink"}, "the coat is one of"),
        ({"layers": -0.1}, "0 to 12 layers"),
        ({"layers": math.nan}, "0 to 12 layers"),
        ({"power_w": 61.0}, "10 to 60 W"),
    ],
)
def test_a_tube_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_a_draw_out_of_bounds_is_refused():
    for draws in ((1.0, 0.5), (0.5, -0.1), (math.nan, 0.5)):
        with pytest.raises(ValueError, match="a draw"):
            tubelight_fate(PAGE, draws)


def test_the_checks_say_what_their_tiles_say():
    checked = {r.key: r for r in results("tubelight")}
    assert all(r.deviation <= r.tolerance for r in checked.values())
    assert f"{checked['frequency'].measured:.1f}" == "1181.7"
    assert f"{checked['stokes'].measured:.3f}" == "0.438"
    assert f"{checked['optimum'].measured:.2f}" == "3.97"
    assert f"{checked['colour'].measured:.4f}" == "0.3805"
    assert f"{checked['red'].expected:.3f}" == "0.265"
    assert f"{100 * checked['output'].deviation:.0f}" == "16"


def test_the_sources_have_the_figures_the_page_takes_from_them():
    said = {case.key: " ".join(source.quote for source in case.sources) for case in checks.CASES}
    assert "two-thirds" in said["output"] and "10–20 percent" in said["output"] and "3400 lumens" in said["output"]
    assert "about four phosphor particles" in said["optimum"] and "87 percent" in said["red"]
    # The 87 percent are a green powder's; the red one's yield is said to be higher.
    assert "close to unity" in said["red"]
