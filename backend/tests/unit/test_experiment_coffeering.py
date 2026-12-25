"""The coffee stain's rim: the engine against the mechanics its page states.

Every figure in the page's sentences is asserted here: the start's 5.6 µl dry in 37 minutes; 30 % of the coffee at the edge
at half the time, half of it after 70 %, almost a quarter in the last tenth; with water all round more than half in the last
tenth; the middle sinking four times as fast as it evaporates; the crossing at 78 % of the radius; ten times the speed at
90 % of the time; what radius and humidity do to the time; the 5 % the flat cap leaves out at 30°. Then the closed forms
against the flow stepped through and the volumes summed, the refusals, and the checks' figures held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import coffee_ring as ring
from staunlabor.domain.experiments import coffeering_evaporation, coffeering_figures, coffeering_place

pytestmark = pytest.mark.unit

START = ring.Drop()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/coffeering"


def test_the_start_holds_5_6_microlitres_and_dries_in_37_minutes():
    f = coffeering_figures(START, 0.0)
    assert (START.radius_mm, START.angle_deg, START.humidity, START.air) == (3.0, 15.0, 50.0, "open")
    assert f"{f.volume_ul:.1f}" == "5.6" and f"{f.dry_s / 60:.0f}" == "37" and f"{f.loss_ug_s:.1f}" == "2.5"
    # What evaporates in all that time is what the drop held.
    assert f.loss_ug_s * f.dry_s == pytest.approx(f.volume_ul * ring.DENSITY, rel=1e-12)
    # The cap's own volume, summed over the radius.
    n = 20_000
    height = [f.height_mm * (1 - ((i + 0.5) / n) ** 2) for i in range(n)]
    summed = sum(2 * math.pi * (i + 0.5) / n * h / n for i, h in enumerate(height)) * START.radius_mm**2
    assert f.volume_ul == pytest.approx(summed, rel=1e-6)


def test_a_drop_of_deegans_dried_faster_than_the_model_allows():
    # His figure 10: 2.08 mm and 0.26 rad, dry after 326 s.
    f = coffeering_figures(ring.Drop(radius_mm=2.08, angle_deg=math.degrees(0.26), humidity=0.0), 0.0)
    assert f"{f.dry_s:.0f}" == "531"
    words = json.loads((LOCALES / "en.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    real = words["experiments"]["coffeering"]["model"]["real"]
    assert all(figure in real for figure in ("2.08 mm", "326 s", "531 s", "20 °C"))


def test_radius_and_humidity_set_the_time_and_not_the_rim():
    f = coffeering_figures(START, 0.5)
    wide = coffeering_figures(replace(START, radius_mm=1.5), 0.5)
    damp = coffeering_figures(replace(START, humidity=90.0), 0.5)
    assert f.dry_s / wide.dry_s == pytest.approx(4) and damp.dry_s / f.dry_s == pytest.approx(5)
    assert f.ring == wide.ring == damp.ring


def test_half_of_the_coffee_is_at_the_edge_after_70_percent_of_the_time():
    def percent(air: str, done: float) -> str:
        return f"{100 * ring.ring_share(air, done):.0f}"

    assert percent("open", 0.5) == "30" and percent("open", 0.7) == "50" and percent("open", 0.9) == "77"
    assert 0.22 < 1 - ring.ring_share("open", 0.9) < 0.25
    assert 0.5 < 1 - ring.ring_share("bath", 0.9) < 0.55
    for air in ("open", "bath"):
        assert ring.ring_share(air, 0.0) == 0 and ring.ring_share(air, 1.0) == 1
    assert all(ring.ring_share("hole", done) == 0 for done in (0.0, 0.5, 1.0))


def test_in_the_middle_the_surface_sinks_four_times_as_fast_as_the_water_leaves():
    # How fast the surface sinks over its average is 2·(1 − x²), which is also what the lid with the hole lets out.
    def sinks(x: float) -> float:
        return 2 * (1 - x * x)

    assert sinks(0) / coffeering_evaporation("open", 0) == 4
    assert all(coffeering_evaporation("hole", x) == pytest.approx(sinks(x)) for x in (0.0, 0.4, 0.9))
    f = coffeering_figures(START, 0.0)
    assert f.balance is not None and f"{100 * f.balance:.0f}" == "78"
    assert coffeering_evaporation("open", f.balance) == pytest.approx(sinks(f.balance))
    bath = coffeering_figures(replace(START, air="bath"), 0.0).balance
    assert bath is not None and coffeering_evaporation("bath", bath) == pytest.approx(sinks(bath))
    assert coffeering_figures(replace(START, air="hole"), 0.0).balance is None
    # Each air's evaporation is given over its own average.
    n = 200_000
    for air in ring.EXPONENT:
        mean = sum(2 * (i + 0.5) / n * coffeering_evaporation(air, (i + 0.5) / n) for i in range(n)) / n
        assert mean == pytest.approx(1, rel=2e-3)


def test_the_flow_is_ten_times_as_fast_at_90_percent_of_the_time():
    speeds = [coffeering_figures(START, done).speed_um_s for done in (0.0, 0.9)]
    assert speeds[0] and speeds[1] and speeds[1] / speeds[0] == pytest.approx(10)
    assert f"{speeds[0]:.1f}" == "1.3"
    assert coffeering_figures(START, 1.0).speed_um_s is None
    assert coffeering_figures(replace(START, air="hole"), 0.5).speed_um_s == 0


@pytest.mark.parametrize("air", ["open", "bath"])
def test_a_grain_stepped_along_with_the_water_is_where_the_closed_form_says(air: str):
    """The flow out of the conservation of water alone: through a ring at x goes what the drop loses in height inside it
    less what evaporates there, both summed; Runge–Kutta along it."""
    lam = ring.EXPONENT[air]

    def speed(x: float, done: float) -> float:
        inside = 1 - (1 - x * x) ** 2 - (1 - (1 - x * x) ** (1 - lam))
        return inside / (4 * x * (1 - x * x) * (1 - done))

    x, done, h = 0.35, 0.0, 1e-4
    for _ in range(6000):
        a = speed(x, done)
        b = speed(x + h / 2 * a, done + h / 2)
        c = speed(x + h / 2 * b, done + h / 2)
        d = speed(x + h * c, done + h)
        x, done = x + h / 6 * (a + 2 * b + 2 * c + d), done + h
    assert x > 0.4 and coffeering_place(air, 0.6, 0.35) == pytest.approx(x, abs=1e-9)


def test_what_began_outside_the_origin_lies_at_the_edge_and_the_rest_does_not():
    for air in ("open", "bath"):
        for done in (0.1, 0.5, 0.95):
            f = coffeering_figures(replace(START, air=air), done)
            origin = f.origin_mm / START.radius_mm
            assert coffeering_place(air, done, origin + 1e-6) == 1 and coffeering_place(air, done, origin - 1e-6) < 1
            # The rim holds what the drop held out there at the start.
            assert f.ring == pytest.approx((1 - origin**2) ** 2)
        assert coffeering_place(air, 1.0, 0.1) == 1 and coffeering_place(air, 0.0, 0.1) == 0.1
    assert coffeering_place("hole", 1.0, 0.3) == 0.3


def test_the_flat_cap_leaves_out_5_percent_at_30_degrees_and_the_exponent_moves_little():
    angle = math.radians(30)
    tall = math.tan(angle / 2)
    cap = math.pi / 6 * tall * (3 + tall**2)
    assert f"{100 * (cap / (math.pi * angle / 4) - 1):.0f}" == "5"
    steep = math.radians(15)
    assert f"{(math.pi - 2 * steep) / (2 * math.pi - 2 * steep):.3f}" == "0.455"


def test_the_engine_refuses_what_is_no_drop():
    for change, says in (
        ({"radius_mm": 0.9}, "1 to 5 mm"),
        ({"radius_mm": math.nan}, "1 to 5 mm"),
        ({"angle_deg": 31.0}, "5 to 30 degrees"),
        ({"humidity": 91.0}, "naught to 90 %"),
        ({"air": "wind"}, "open, bath or hole"),
    ):
        with pytest.raises(ValueError, match=says):
            replace(START, **change)
    for done in (-0.1, 1.1, math.nan):
        with pytest.raises(ValueError, match="the time is a share"):
            coffeering_figures(START, done)
    with pytest.raises(ValueError, match="the place is a share"):
        coffeering_place("open", 0.5, 1.5)
    with pytest.raises(ValueError, match="below one"):
        coffeering_evaporation("open", 1.0)


def test_the_six_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("coffeering")}
    assert list(found) == ["loss", "life", "half", "origin", "bath", "rush"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert [r.key for r in found.values() if r.derived] == ["bath"]
    assert found["loss"].expected == 16.5 and f"{found['loss'].measured:.1f}" == "16.6"
    assert f"{found['half'].measured:.3f}" == "0.500" and f"{found['origin'].measured:.2f}" == "2.02"
    assert found["bath"].measured < 0.5
    assert f"{100 * (found['rush'].measured / found['rush'].expected - 1):.1f}" == "1.7"
    assert f"{found['life'].setting['humidity']:.1f}" == "30.6"


def test_the_german_sentences_carry_these_figures():
    words = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["coffeering"]
    text = {
        k: v.replace("\u00a0", " ") for part in ("model", "computed", "rim", "sweet") for k, v in words[part].items()
    }
    for key, figures in {
        "life": ("3 mm", "15°", "5.6 µl", "50 %", "37 Minuten"),
        "gap": ("viermal",),
        "flow": ("90 %", "zehnmal"),
        "rim": ("30 %", "70 %", "die Hälfte", "Fast ein Viertel"),
        "caption": ("70 %", "mehr als die Hälfte"),
        "quarrel": ("78 %",),
        "values": ("17.3 g",),
        "left_out": ("30°", "5 %"),
    }.items():
        assert all(figure in text[key] for figure in figures), key
