"""The missing piece one hears anyway: the engine against what its page states.

Every figure in the page's sentences is asserted here: Temperley's worked example and the shares of his table; the E of the ode at
39.2 % with its neighbours and 5.5 % without; how often the model is right in each tune; the notes to choose from, 20, 5 and 3, and
19 and 457 for notes drawn by lot; the scale's F; what the noise and the silence hide; the measured scores of the study on speech;
the page's texts held to these numbers; the refusals; and the checks.
"""

from __future__ import annotations

import json
import math
import random
from dataclasses import replace
from functools import partial
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import melody_gap as e
from staunlabor.domain.experiments import missingpiece_choices, missingpiece_figures

pytestmark = pytest.mark.unit

PAGE = e.Setup()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/missingpiece"

#: Warren 1970, as Wikipedia gives it: listeners, and those who noticed nothing missing.
WARREN = (20, 19)
#: Temperley 2008, §3: the folk melodies counted.
SONGS = 6149
#: Vijayasarathy and Barman 2020: adults, mean scores with silence, with the noise that helped least (+5 dB) and most (−10 dB), and
#: that last ratio, dB. A point a keyword, ten sentences of four a list.
SPEECH = (20, 22.5, 25.8, 32.5, 10)


def _texts(code: str) -> dict[str, dict[str, str]]:
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    return page["experiments"]["missingpiece"]


def _says(point: str, text: str, *numbers: float) -> None:
    for number in numbers:
        assert str(number).replace(".", point) in text, (number, text)


def _every(tune: e.Tune, **heard: int) -> list[e.GapFigures]:
    return [missingpiece_figures(e.Setup(tune, cut, **heard)) for cut in range(1, len(e.TUNES[tune]) + 1)]


def test_two_notes_and_a_third_give_the_author_s_own_number():
    """Temperley 2006: "log(P(Bb4, C4, D4) / P(Bb4, C4)) = –1.955"."""
    after = missingpiece_figures(e.Setup("pair", 3)).missing_chance
    assert e.TUNES["pair"] == (58, 60, 62) and f"{math.log(after):.2f}" == "-1.95"
    assert math.log(after) == pytest.approx(-1.955, abs=7e-4)
    # With the B flat above the C, as the paper spells it, another number comes out.
    above = e.weights((70, 60), ())
    assert f"{math.log(above[62 - 53] / sum(above)):.2f}" == "-1.91"


def test_the_profiles_are_the_paper_s():
    assert sum(e.MAJOR) == pytest.approx(1) and sum(e.MINOR) == pytest.approx(0.999)
    assert [f"{100 * e.MAJOR[i]:.1f}" for i in (0, 7, 1)] == ["18.4", "21.4", "0.1"]
    assert (e.CENTRE_MEAN, e.CENTRE_VAR, e.RANGE_VAR, e.STEP_VAR, e.MAJOR_SHARE) == (68, 13.2, 29, 7.2, 0.88)
    # His equation (5): range and step together have a variance of 5.8.
    assert f"{e.RANGE_VAR * e.STEP_VAR / (e.RANGE_VAR + e.STEP_VAR):.1f}" == "5.8"


@pytest.mark.parametrize(
    ("last", "centre", "tonic", "minor"), [(None, 68, 0, False), (60, 68, 0, False), (72, 50, 7, True)]
)
def test_the_next_note_s_chances_add_up_to_one(last, centre, tonic, minor):
    middle = centre if last is None else last
    notes = range(middle - e.REACH, middle + e.REACH + 1)
    assert sum(e.note_chance(x, last, centre, tonic, minor) for x in notes) == pytest.approx(1)


def test_after_middle_c_in_c_major_the_drawn_profile_of_the_paper_comes_out():
    """Figure 5: C major, centre A flat, the note before middle C: D and C highest, near 0.29 and 0.28, then E, near 0.22."""
    c, d, following = (e.note_chance(x, 60, 68, 0, False) for x in (60, 62, 64))
    assert d > c > following
    assert (c, d, following) == pytest.approx((0.28, 0.29, 0.22), abs=0.01)


def test_the_page_opens_with_the_missing_e_and_guesses_it():
    f = missingpiece_figures(PAGE)
    assert (PAGE.tune, PAGE.cut, PAGE.fill) == ("ode", 7, "noise") and (f.missing, f.guess, f.place) == (64, 64, 1)
    assert f"{100 * f.missing_chance:.1f} {f.bits:.2f}" == "39.2 1.35"
    assert sum(f.chances) == pytest.approx(1) and len(f.chances) == len(e.PITCHES) == 25
    alone = missingpiece_figures(replace(PAGE, before=0, after=0))
    assert f"{100 * alone.missing_chance:.1f}" == "5.5"


def test_the_model_is_right_11_of_15_times_in_the_ode_and_3_of_14_in_the_star_s_tune():
    right = {tune: sum(f.guess == f.missing for f in _every(tune)) for tune in ("ode", "twinkle")}
    assert right == {"ode": 11, "twinkle": 3}
    assert (len(e.TUNES["ode"]), len(e.TUNES["twinkle"])) == (15, 14)
    assert max(f.place for f in _every("ode")) == 3


def test_neighbours_leave_3_of_20_notes_in_the_ode_and_lead_astray_among_notes_drawn_by_lot():
    ode = missingpiece_choices("ode")
    assert [f"{n:.0f}" for n in ode] == ["20", "5", "3"]
    assert [f"{n:.0f}" for n in missingpiece_choices("dice")] == ["19", "142", "457"]
    # The geometric mean of the chances, turned over.
    chances = [f.missing_chance for f in _every("ode")]
    assert ode[2] == pytest.approx(math.prod(chances) ** (-1 / 15), rel=1e-12)
    none, before, both = missingpiece_choices("pair")
    assert none > before > both


def test_the_notes_drawn_by_lot_were_drawn():
    assert e.TUNES["dice"] == tuple(random.Random(675).choices(range(60, 73), k=15))


def test_the_scale_s_fourth_note_shows_that_the_model_knows_no_direction():
    f = missingpiece_figures(e.Setup("scale", 4))
    assert (f.missing, f.guess) == (65, 67)
    assert f"{100 * f.guess_chance:.1f} {100 * f.missing_chance:.1f}" == "34.7 19.9"


def test_the_noise_hides_every_note_and_silence_none():
    f = missingpiece_figures(PAGE)
    silent = missingpiece_figures(replace(PAGE, fill="silence"))
    assert (e.TONE_DB, e.NOISE_DB) == (55, 75) and f"{f.spare_db:.1f} {silent.spare_db:.1f}" == "7.8 -46.2"
    edges = [e.NOISE_HZ * 2 ** (sign * e.NOISE_OCT / 2) for sign in (-1, 1)]
    assert [f"{hz:.0f}" for hz in edges] == ["220", "622"]
    assert f"{edges[1] - edges[0]:.0f}" == "402"
    assert f"{75 - 10 * math.log10(edges[1] - edges[0]):.2f}" == "48.95"
    for tune in e.TUNES:
        assert min(g.spare_db for g in _every(tune)) > 5
        # The tile's sign in silence: every note lies above the threshold.
        assert all(missingpiece_figures(e.Setup(tune, cut, fill="silence")).spare_db < 0 for cut in (1, 2, 3))
        # What fills the hole says nothing about which note belongs there.
        assert missingpiece_figures(e.Setup(tune, 2, fill="silence")).chances == e.chances(e.Setup(tune, 2))


def test_the_texts_say_these_numbers():
    for code, point in (
        ("de-CH", "."),
        ("en", "."),
        ("es", ","),
        ("fr", ","),
        ("it", ","),
        ("hu", ","),
        ("zh", "."),
    ):
        t = _texts(code)
        says = partial(_says, point)
        says(t["at"]["cough"], *WARREN)
        says(t["model"]["intro"], SONGS)
        says(t["model"]["speech"], *SPEECH)
        says(t["model"]["note_numbers"], 18.4, 21.4, 0.1)
        says(t["model"]["hole_numbers"], 39.2, 5.5, 15, 11, 14)
        says(t["model"]["hidden_numbers"], 55, 75, 220, 622, 7.8, 46.2)
        says(t["sweet"]["numbers"], 20, 5, 3)
        says(t["sweet"]["wrong"], 19, 457, 25)
        says(t["computed"]["sums"], len(e.PITCHES), 24, len(e.CENTRES))
        says(t["computed"]["left_out"], 34.7, 19.9)
        assert len(t["notes"].split(" ")) == 12


@pytest.mark.parametrize(
    "change",
    [{"tune": "anthem"}, {"fill": "cough"}, {"cut": 0}, {"cut": 16}, {"before": -1}, {"after": -1}],
)
def test_it_refuses_what_is_not_on_the_page(change):
    with pytest.raises(ValueError, match="the "):
        replace(PAGE, **change)


def test_the_checks_hold_and_their_titles_say_their_values():
    found = {r.key: r for r in results("missingpiece")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    page = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))
    titles = page["experiments"]["checks"]["cases"]["missingpiece"]
    for key, r in found.items():
        assert f"{r.expected:.2f}".replace("-", "−") in titles[key]["title"], key
