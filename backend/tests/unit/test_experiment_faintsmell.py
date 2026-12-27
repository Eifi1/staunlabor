"""The nose's thresholds: the engine against the figures its page states.

Asserted here: a millionth of a gram of the warning smell in a room, one molecule in 115 thousand million, and still 43
thousand million in a sniff; propane's 135 g; the bottle's 1.6 ng; the half of all the steps of a tenth; and the sources' figures.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import odour_threshold as e

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/faintsmell"


def at(substance: str, tenths: float = 4.0, room: float = 50.0) -> e.SmellFigures:
    return e.figures(e.Setup(substance, tenths, room))


def test_a_millionth_of_a_gram_of_the_warning_smell_fills_a_room():
    f = at("mercaptan")
    assert f"{1e6 * f.least_g:.1f}" == "1.1"
    assert f"{f.times / f.share / 1e9:.0f}" == "115"
    assert f"{f.least_sample / 1e9:.0f}" == "43"
    # The page's start: a tenth of a milligram, ninety times enough.
    assert (f"{1e3 * f.mass_g:.1f}", f"{f.times:.0f}") == ("0.1", "91")


def test_the_same_room_needs_very_different_amounts_of_the_seven():
    assert f"{at('propane').least_g:.0f}" == "135"
    assert f"{1e3 * at('ethanol').least_g:.0f}" == "49"
    assert f"{1e3 * at('limonene').least_g:.0f}" == "11"
    assert f"{1e6 * at('sulphide').least_g:.0f}" == "29"
    assert f"{1e6 * at('geosmin').least_g:.1f}" == "2.4"
    # A gram of propane is not smelled even in the smallest room.
    assert at("propane", 0.0, e.ROOM_M3[0]).times < 1
    # Propane's threshold over the warning smell's, in volume: 170 million.
    ratio = e.SUBSTANCES["propane"].threshold / e.SUBSTANCES["mercaptan"].threshold
    assert f"{ratio / 1e6:.0f}" == "172"


def test_two_thousand_millionths_of_a_gram_are_noticed_in_a_bottle():
    f = at("cork")
    assert f"{1e9 * f.least_g:.1f}" == "1.6"
    # Rejected from 3.1 ng/L on: 2.3 ng in the bottle.
    assert f"{REJECTED_NG_L * e.BOTTLE_L:.1f}" == "2.3"
    assert f"{f.least_sample / 1e9:.0f}" == "60"
    # The room does not matter to the bottle.
    assert at("cork", 5.0, 10.0) == at("cork", 5.0, 1000.0)


def test_the_nose_gives_up_half_way_to_the_last_molecule():
    steps = {r.substance: r for r in e.rungs()}
    gas = steps["mercaptan"]
    assert (f"{gas.nose:.1f}", f"{gas.last:.1f}") == ("11.1", "21.7")
    assert 0.5 < gas.nose / gas.last < 0.52
    assert [r.nose for r in e.rungs()] == sorted(r.nose for r in e.rungs())
    assert f"{steps['propane'].nose:.1f}" == "2.8"


@pytest.mark.parametrize("name", list(e.SUBSTANCES))
@pytest.mark.parametrize("room", [10.0, 50.0, 1000.0])
def test_a_tenth_of_the_amount_is_a_tenth_of_everything_and_the_steps_end_at_the_threshold(name: str, room: float):
    one, next_ = at(name, 3.0, room), at(name, 4.0, room)
    for key in ("mass_g", "share", "times", "sample"):
        assert getattr(one, key) == pytest.approx(10 * getattr(next_, key), rel=1e-12)
    assert one.least_g == next_.least_g
    assert 10**-one.least_tenths == pytest.approx(one.least_g, rel=1e-12)
    # One sniff's molecules over the threshold's are the amount over the smallest.
    assert one.sample / one.least_sample == pytest.approx(one.times, rel=1e-12)


def test_the_drawn_cube_always_holds_twenty_molecules_or_more_and_never_a_crowd():
    for name in e.SUBSTANCES:
        for tenth in range(121):
            for room in (10.0, 50.0, 137.0, 1000.0):
                f = at(name, tenth / 10, room)
                assert e.FEWEST * (1 - 1e-9) <= f.cube_count <= e.FEWEST * 2.5**3 * (1 + 1e-9)
                lead = f.cube_um / 10 ** math.floor(math.log10(f.cube_um) + 1e-9)
                assert min(abs(lead - step) for step in (1, 2, 5)) < 1e-9
                # A sniff always holds hundreds: the pictures never come down to one molecule.
                assert f.sample > 600


def test_air_and_wine_are_counted_by_their_moles():
    assert f"{1 / e.moles_per_litre(False):.2f}" == "24.47"
    assert f"{e.moles_per_litre(True):.1f}" == "55.3"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"substance": "rose"}, "no such substance"),
        ({"tenths": -0.1}, "0 to 12 steps"),
        ({"tenths": math.nan}, "0 to 12 steps"),
        ({"tenths": 12.1}, "0 to 12 steps"),
        ({"room_m3": 9.0}, "10 to 1000"),
        ({"room_m3": math.inf}, "10 to 1000"),
    ],
)
def test_the_engine_refuses_what_the_page_does_not_have(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        e.Setup(**change)


def test_the_six_checks_hold_and_are_the_ones_their_words_state():
    found = {r.key: r for r in results("faintsmell")}
    assert list(found) == ["bottle", "one_in", "warning", "propane", "sniff", "cube"]
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key in ("sniff", "cube"))
    said = {
        "bottle": "1.575",
        "one_in": "114.9",
        "warning": "1.105",
        "propane": "135.0",
        "sniff": "42.83",
        "cube": "155.1",
    }
    for key, words in said.items():
        assert f"{found[key].expected:.{len(words.split('.')[1])}f}" == words, key


#: The page's figures that are a source's: wine drinkers' rejection, ng/L (Prescott and colleagues); the experts' lowest and
#: highest threshold, ng/L (Wikipedia, "Cork taint"); the threshold of ethyl mercaptan elsewhere, a part in so many (Wikipedia,
#: "Ethanethiol"); Nagata's six panelists and how far his repeats lay apart, and a bag of three.
REJECTED_NG_L = 3.1
EXPERTS_NG_L = (0.3, 250)
ELSEWHERE = 2.8e9
PANEL, REPEATS, BAGS = 6, 5, 3


def test_the_german_words_carry_the_sources_figures():
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    model = words["experiments"]["faintsmell"]["model"]
    assert f"{EXPERTS_NG_L[0]} bis {EXPERTS_NG_L[1]} ng/L" in model["people"]
    assert f"{ELSEWHERE / 1e9} Milliarden" in model["people"]
    assert f"{1 / ELSEWHERE / e.SUBSTANCES['mercaptan'].threshold:.0f}-mal" in model["people"]
    assert f"das {REPEATS}-Fache" in model["people"]
    assert (PANEL, BAGS) == (6, 3) and "sechs geübte" in model["bags"] and "drei Beutel" in model["bags"]
    assert f"{REJECTED_NG_L} ng/L" in model["wine"] and "2.1 ng/L" in model["wine"]
