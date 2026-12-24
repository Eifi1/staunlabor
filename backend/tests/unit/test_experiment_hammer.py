"""The hammer without a kick (``dead_blow.py``): the figures its page, its checks and its
docs state, the blow against the laws of momentum and energy, and what the engine refuses."""

from __future__ import annotations

import json
import math
import random
from dataclasses import replace
from itertools import product
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain.checks import hammer as checks
from staunlabor.domain.experiments import dead_blow as e

PAGE = e.Setup()
#: The shot's share of the head in the patent US 7,134,363 B2, and the preferred one, per cent.
PATENT, PREFERRED = (25, 70), (30, 60)
#: B. Y. Lim's damper for Mars Observer: "a sealed pocket 85 percent full of 0.76-mm diameter stainless steel balls"
#: ("“Dead-blow” hammer design applied to a calibration target mechanism", NASA, N91-24606).
POCKET_FULL_PERCENT, BALL_MM = 85, 0.76
#: Pacheco-Vázquez and Dorbolo (Sci. Rep. 3, 2158, 2013): no bounce from about 1.5·e times the empty tube's mass on.
TUBE_FACTOR = 1.5
_LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"


def _words(language: str) -> dict[str, Any]:
    return json.loads((_LOCALES / f"{language}.json").read_text(encoding="utf-8"))["experiments"]["hammer"]


def _of(**change: float | str) -> e.BlowFigures:
    return e.figures(replace(PAGE, **change))  # type: ignore[arg-type]


def test_the_page_starts_with_a_head_that_stays_beside_one_that_jumps() -> None:
    f = e.figures(PAGE)
    assert (e.HEAD_KG, e.SPEED) == (1.0, 5.0)
    assert f.rebound == pytest.approx(0.04)
    assert f.jump_m < 0.0001
    assert f.solid_rebound == pytest.approx(3.0)
    assert round(100 * f.solid_jump_m) == 46
    assert (round(f.peak_n / 1000), round(f.solid_peak_n / 1000)) == (28, 35)
    assert (round(1000 * f.push_s, 2), round(1000 * f.solid_push_s, 2)) == (0.28, 0.36)
    assert round(1000 * f.landed_s, 1) == 1.4  # type: ignore[operator]
    assert not f.pressed
    assert f.strikes == 1
    assert f.second_s is None


def test_the_kick_goes_into_the_shot_and_not_into_the_thing_struck() -> None:
    f = e.figures(PAGE)
    assert f.before_j == 12.5
    assert round(f.shot_j, 1) == 7.5
    assert round(100 * f.shot_j / f.before_j) == 60
    assert round(f.struck_j, 1) == 5.0
    assert f.solid_struck_j == pytest.approx(8.0)
    assert f.solid_impulse_ns == pytest.approx(8.0)
    assert round(f.impulse_ns, 1) == 5.0


def test_the_quiet_share_follows_from_the_restitution() -> None:
    assert e.quiet_share(0.6) == pytest.approx(0.375)
    # Morrison and Petry's machinist's hammer and their cast-iron one, each the mean of two readings.
    steel, iron = (0.9539 + 0.9405) / 2, (0.6829 + 0.7265) / 2
    assert (round(steel, 2), round(iron, 2)) == (0.95, 0.70)
    assert (round(100 * e.quiet_share(steel)), round(100 * e.quiet_share(iron))) == (49, 41)
    # As a mass it is e times the shell's; Pacheco-Vázquez and Dorbolo measured 1.5 e.
    share = e.quiet_share(0.6)
    assert share / (1 - share) == pytest.approx(0.6)
    assert _of(share=0.375).rebound == pytest.approx(0, abs=1e-9)


def test_too_much_shot_strikes_a_second_time() -> None:
    f = _of(share=0.7)
    assert f.strikes == 2
    assert round(f.rebound, 2) == 1.56
    assert round(1000 * f.second_s, 1) == 2.7  # type: ignore[arg-type]
    # The shot goes on with 2.6 m/s, of which the second blow gives back the share e.
    assert f.rebound == pytest.approx(0.6 * (0.7 * 5 - 0.3 * 3))


def test_shot_that_lands_too_early_hardly_stills_anything() -> None:
    rubber = _of(face="rubber", gap_m=0.002)
    assert rubber.pressed
    assert round(rubber.rebound, 2) == 2.85
    assert round(1000 * rubber.landed_s, 1) == 1.8  # type: ignore[operator]
    # With a way ten times as long it lands after the face has let go, and stills it.
    far = _of(face="rubber", gap_m=0.02)
    assert not far.pressed
    assert far.rebound == pytest.approx(0.04)
    # On steel even two millimetres are enough.
    assert _of(gap_m=0.002).rebound == pytest.approx(0.04)


def test_the_page_tells_of_the_patent_the_probe_and_the_tubes_what_their_sources_say() -> None:
    quote = next(s.quote for c in checks.CASES if c.key == "quiet" for s in c.sources if "patent" in s.cite)
    assert f"{PATENT[0]}% to {PATENT[1]}%" in quote
    assert f"{PREFERRED[0]}% to {PREFERRED[1]}% being more preferred" in quote
    german, english = _words("de-CH")["model"], _words("en")["model"]
    assert f"{PATENT[0]} bis {PATENT[1]} %" in german["quiet_numbers"]
    assert f"{PREFERRED[0]} bis {PREFERRED[1]} %" in german["quiet_numbers"]
    assert f"{PATENT[0]} to {PATENT[1]}%" in english["quiet_numbers"]
    assert f"{PREFERRED[0]} to {PREFERRED[1]}%" in english["quiet_numbers"]
    for words in (german, english):
        assert str(POCKET_FULL_PERCENT) in words["space"]
        assert f"{BALL_MM} mm" in words["space"]
        assert str(TUBE_FACTOR) in words["measured"]


def test_a_soft_face_presses_longer_and_less() -> None:
    solids = [_of(face=face) for face in ("steel", "plastic", "rubber")]
    assert [round(f.solid_peak_n / 1000, 1) for f in solids] == [35.4, 7.1, 2.7]
    assert [round(1000 * f.solid_push_s, 1) for f in solids] == [0.4, 1.8, 4.6]


def test_momentum_and_energy_keep_their_books_everywhere() -> None:
    draw = random.Random(1)
    for _ in range(3000):
        s = e.Setup(draw.uniform(0, 0.8), draw.uniform(0.001, 0.05), draw.uniform(0.05, 1), draw.choice(list(e.FACES)))
        blow = e.strike(s)
        f = e.figures(s, blow)
        assert blow.stretches[-1].lasts == math.inf
        # The force added up over its time is what the head's momentum changed by.
        assert f.impulse_ns == pytest.approx(e.HEAD_KG * (e.SPEED + f.rebound), rel=1e-9)
        assert f.struck_j > -1e-9
        assert -1e-9 < f.rebound < f.solid_rebound + 1e-9
        # And no two stretches leave a jump between them.
        for a, b in zip(blow.stretches, blow.stretches[1:], strict=False):
            assert e.way_m(a, a.lasts) == pytest.approx(e.way_m(b, 0.0), abs=1e-12)


def test_a_late_landing_leaves_what_the_two_momenta_leave() -> None:
    for share, restitution in product((0.1, 0.3, 0.45), (0.3, 0.6, 0.95)):
        left = restitution * (1 - share) - share
        want = left if left > 0 else -restitution * left
        assert _of(share=share, restitution=restitution).rebound == pytest.approx(5 * want)


def test_every_corner_of_the_sliders_gives_a_blow_and_every_status_occurs() -> None:
    seen = set()
    for share, gap, back, face in product((0.0, 0.1, 0.37, 0.7), (0.002, 0.02), (0.2, 0.6, 0.95), e.FACES):
        f = _of(share=share, gap_m=gap, restitution=back, face=face)
        assert f.peak_n <= f.solid_peak_n + 1e-9
        assert (f.landed_s is None) == (share == 0)
        # The picture shows 16 ms: the solid head rises 76 mm in it at the most.
        assert f.solid_rebound * 0.016 <= 0.0761
        seen.add("early" if f.pressed else f.strikes)
    assert seen == {"early", 1, 2}


def test_the_checks_hold() -> None:
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key
    values = {c.key: c.measured() for c in checks.CASES}
    assert round(values["claw"], 2) == 4.48
    assert round(values["quiet"], 1) == 48.6
    assert round(values["late"], 2) == 1.4
    assert round(values["impulse"], 2) == 6.4
    assert round(values["contact"], 2) == 1.78
    assert round(values["peak"], 1) == 28.3


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"share": 0.9}, "80 per cent"),
        ({"share": math.nan}, "80 per cent"),
        ({"gap_m": 0.0}, "millimetres"),
        ({"restitution": 1.1}, "gives back"),
        ({"face": "glass"}, "steel"),
    ],
)
def test_it_refuses_what_is_no_hammer(change: dict[str, float | str], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        _of(**change)
