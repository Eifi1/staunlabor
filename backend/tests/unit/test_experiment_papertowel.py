"""Water that climbs by itself: every figure the page's prose states, and the engine against ways of its own."""

from __future__ import annotations

import itertools
import json
import math
import re
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.checks.papertowel import CASES
from staunlabor.domain.experiments import capillary_rise as engine
from staunlabor.domain.experiments import papertowel_figures, sap_ascent

PAGE = engine.Race()
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/papertowel"
#: Murthy and Kumar 2024, table 2: ethanol in grade 1 paper, the height its pull would give and where it stopped, mm; and how much
#: too high the constant-evaporation model came out in the earlier experiment they report on, per cent.
ETHANOL_LIFT_MM, ETHANOL_END_MM, TOO_HIGH_PCT = 88, 15, 35


def at(**change: float) -> engine.RaceFigures:
    return papertowel_figures(replace(PAGE, **change))


def tube_cm(width_mm: float, seconds: float) -> float:
    return 100 * engine.height_m(engine.tube_pace(width_mm / 2000, 1.0), seconds)


def paper_seconds(cm: float) -> float:
    return engine.time_s(engine.paper_pace(1.0, PAGE.drying_g), cm / 100)


def words(code: str) -> dict:
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8").replace("\u00a0", " "))
    return page["experiments"]["papertowel"]


def test_the_page_starts_ten_minutes_in_with_the_glass_full_and_the_paper_half_way():
    f = papertowel_figures(PAGE)
    assert f"{f.tube_cm:.1f} {f.tube_end_cm:.1f} {f.paper_cm:.1f} {f.paper_end_cm:.1f}" == "29.7 29.7 6.4 11.9"
    assert f"{f.tube_most_min:.1f} {f.speed_mm_min:.1f}" == "2.3 2.6"
    assert f"{f.best_mm:.3f} {f.best_cm:.0f}" == "0.040 48"


def test_half_as_wide_is_twice_as_high_and_a_tube_of_three_hundredths_lifts_almost_a_metre():
    assert at(width_mm=0.2).tube_end_cm == pytest.approx(papertowel_figures(PAGE).tube_end_cm / 2, rel=1e-12)
    assert f"{at(width_mm=0.4).tube_end_cm:.1f}" == "7.4"
    assert 98 < at(width_mm=0.03).tube_end_cm < 100
    # … but it is a long climb: after an hour the water has done 83 cm of it.
    assert 80 < at(width_mm=0.03, time_min=60).tube_cm < 85


def test_twice_the_way_takes_four_times_as_long_without_weight_and_drying():
    assert at(time_min=40).root_cm == pytest.approx(2 * at(time_min=10).root_cm, rel=1e-12)
    assert at(time_min=30).root_cm == pytest.approx(13.0, rel=1e-12)


def test_the_first_centimetre_takes_eleven_seconds_and_eight_take_eighteen_minutes():
    assert f"{paper_seconds(1):.0f}" == "11"
    assert f"{paper_seconds(8) / 60:.0f}" == "18"


def test_the_paper_s_pull_would_reach_23_cm_and_drying_ends_the_climb_at_12():
    f = papertowel_figures(PAGE)
    assert f"{f.paper_lift_cm:.0f} {f.paper_end_cm:.0f}" == "23 12"
    assert at(drying_g=0).paper_end_cm == pytest.approx(f.paper_lift_cm, rel=1e-12)
    ends = [at(drying_g=g).paper_end_cm for g in (0, 25, 50, 100, 200)]
    assert ends == sorted(ends, reverse=True)
    assert PAGE.drying_g == 50


def test_the_paper_is_248_times_slower_than_a_smooth_tube_of_its_radius():
    smooth, paper = engine.tube_pace(engine.PAPER_RADIUS_M, 1.0), engine.paper_pace(1.0, 0.0)
    assert f"{smooth.a / paper.a:.0f}" == "248"
    # Both have the same ceiling, so with the weight the ratio of the times is the same.
    assert engine.time_s(paper, 0.1) / engine.time_s(smooth, 0.1) == pytest.approx(smooth.a / paper.a, rel=1e-9)
    # It pulls like a tube 0.13 mm wide and is as slow as a smooth one of 0.0005 mm; a square metre holds 86 g.
    assert f"{2000 * engine.PAPER_RADIUS_M:.2f}" == "0.13"
    alike = 2000 * 4 * engine.VISCOSITY_PA_S * paper.a / engine.TENSION_N_M
    assert f"{alike:.4f}" == "0.0005"
    assert engine.tube_pace(alike / 2000, 1.0).a == pytest.approx(paper.a, rel=1e-12)
    assert f"{engine.WATER_KG_M3 * engine.PAPER_GAPS * engine.PAPER_THICK_M * 1000:.0f}" == "86"


def test_paper_is_slower_than_the_tubes_the_trick_names():
    for width, seconds in ((0.34, 1), (0.086, 60), (0.022, 3600)):
        assert engine.tube_pace(width / 2000, 1.0).a > 10 * engine.paper_pace(1.0, 0.0).a
        assert tube_cm(width, seconds) > 100 * engine.height_m(engine.paper_pace(1.0, 0.0), seconds)


@pytest.mark.parametrize(
    ("seconds", "width", "height"), [(1, "0.34", "5.7"), (60, "0.086", "22.3"), (3600, "0.022", "87.4")]
)
def test_each_time_has_a_best_tube_of_its_own(seconds, width, height):
    best = engine.best_width_mm(seconds, 1.0)
    assert f"{best:.{len(width) - 2}f}" == width
    assert f"{tube_cm(best, seconds):.1f}" == height
    # Every other tube stands lower then, and this one has done 64.5 % of its ceiling.
    others = [best * 1.02**k for k in range(-60, 61) if k]
    assert all(tube_cm(other, seconds) < tube_cm(best, seconds) for other in others)
    share = tube_cm(best, seconds) / (100 * engine.ceiling_m(best / 2000, 1.0))
    assert share == pytest.approx(engine.BEST_SHARE, rel=1e-9)


def test_the_best_share_solves_its_equation_and_sixty_times_the_time_gives_not_quite_four_times_the_height():
    y = engine.BEST_SHARE
    assert 3 * (-y - math.log1p(-y)) * (1 - y) == pytest.approx(y * y, rel=1e-13)
    first, second = at(time_min=1).best_cm, at(time_min=60).best_cm
    assert first and second and second / first == pytest.approx(60 ** (1 / 3), rel=1e-12)
    assert 3.8 < 60 ** (1 / 3) < 4


@pytest.mark.parametrize(
    "race", [PAGE, replace(PAGE, angle_deg=70, drying_g=200), replace(PAGE, drying_g=0, time_min=120)]
)
def test_the_paper_follows_its_equation_step_by_step(race):
    """``h·dh/dt = a − b·h − c·h²`` by Runge and Kutta in the root of the time, in which the start is no corner."""
    pace = engine.paper_pace(engine.wetting(race.angle_deg), race.drying_g)

    def slope(root: float, h: float) -> float:
        return math.sqrt(2 * pace.a) if root == 0 else 2 * root * (pace.a / h - pace.b - pace.c * h)

    steps = 4000
    step, h = math.sqrt(60 * race.time_min) / steps, 0.0
    for k in range(steps):
        s = k * step
        k1 = slope(s, h)
        k2 = slope(s + step / 2, h + step / 2 * k1)
        k3 = slope(s + step / 2, h + step / 2 * k2)
        k4 = slope(s + step, h + step * k3)
        h += step / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    assert 100 * h == pytest.approx(papertowel_figures(race).paper_cm, rel=1e-5)


def test_the_speed_is_the_slope_of_the_height():
    ahead, behind = at(time_min=10.01).paper_cm, at(time_min=9.99).paper_cm
    assert papertowel_figures(PAGE).speed_mm_min == pytest.approx(10 * (ahead - behind) / 0.02, rel=1e-5)


def test_wider_tubes_than_the_slider_s_would_overshoot():
    """Near its height the column swings with ``g/H`` and is braked by ``8η/(ρ·r²)``: it swings once the first wins."""

    def swings(width_mm: float) -> bool:
        r = width_mm / 2000
        brake = 8 * engine.VISCOSITY_PA_S / (engine.WATER_KG_M3 * r * r)
        return brake**2 < 4 * engine.GRAVITY / engine.ceiling_m(r, 1.0)

    assert not swings(0.945) and swings(0.955)
    assert engine.WIDTH_MM[1] == 0.9


def test_nothing_climbs_at_a_right_angle_and_nothing_has_climbed_at_the_start():
    dry = at(angle_deg=90)
    assert dry.tube_end_cm == dry.tube_cm == dry.paper_end_cm == dry.paper_cm == dry.root_cm == 0
    assert dry.tube_most_min is None and dry.speed_mm_min is None and dry.best_mm is None and dry.best_cm is None
    start = at(time_min=0)
    assert start.tube_cm == start.paper_cm == 0 and start.speed_mm_min is None and start.best_mm is None


def test_the_water_never_passes_its_end_and_never_falls():
    for width in engine.WIDTH_MM:
        for drying in engine.DRYING_G:
            course = [at(width_mm=width, drying_g=drying, time_min=m) for m in (0, 0.1, 1, 10, 60, 120)]
            for f, later in itertools.pairwise(course):
                assert f.paper_cm < later.paper_cm <= later.paper_end_cm
                assert f.tube_cm <= later.tube_cm <= later.tube_end_cm
            assert all(f.paper_cm <= f.root_cm for f in course)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"width_mm": 0.02}, "0.03 to 0.9 mm"),
        ({"width_mm": math.nan}, "0.03 to 0.9 mm"),
        ({"angle_deg": 91}, "0 to 90 degrees"),
        ({"drying_g": -1}, "0 to 200 g"),
        ({"time_min": 121}, "0 to 120 minutes"),
    ],
)
def test_it_refuses_what_the_page_cannot_set(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


def test_the_checks_hold_and_say_what_they_compute():
    shown = {r.key: (r.expected, r.deviation <= r.tolerance, r.derived) for r in results("papertowel")}
    assert all(holds for _, holds, _ in shown.values())
    assert [key for key, (_, _, derived) in shown.items() if not derived] == ["jurin"]
    titles = {"jurin": "7.4", "quarter": "6.5", "most": "2.27", "lift": "23.2", "drying": "11.9", "climb": "6.42"}
    cases = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["checks"]["cases"]
    for key, figure in titles.items():
        assert f"{shown[key][0]:.{len(figure.split('.')[1])}f}" == figure
        assert figure in cases["papertowel"][key]["title"]
    for case in CASES:
        assert all(source.url.startswith("https://") for source in case.sources)
        assert ("step" in cases["papertowel"][case.key]) == case.derived


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_first_check_says_how_its_figure_follows_from_the_sources_formula(code):
    why = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["checks"]["cases"][
        "papertowel"
    ]["jurin"]["why"]
    figures = re.sub(r"(\d),(\d)", r"\1.\2", why)
    assert f"{100 * 1.48e-5 / 0.2e-3:.1f}" == "7.4"
    assert all(figure in figures for figure in ("7.4", "1.48·10⁻⁵", "0.2", "70"))
    quote = next(case for case in CASES if case.key == "jurin").sources[0].quote
    assert "1.48 × 10⁻⁵" in quote and "0.2 mm radius" in quote and "70 mm" in quote


def test_the_sources_figures_in_the_text_are_the_ones_they_give():
    says = words("en")
    unsure = says["computed"]["unsure"]
    assert f"{TOO_HIGH_PCT} %" in unsure and f"{ETHANOL_END_MM} mm" in unsure and f"{ETHANOL_LIFT_MM} mm" in unsure
    assert any(f"~{TOO_HIGH_PCT}%" in source.quote for case in CASES for source in case.sources)
    assert f"{1000 * engine.PAPER_THICK_M:.2f} mm" in says["computed"]["sources"]
    # The tree the page links to: more than a hundred metres.
    assert sap_ascent.Tree().height_m > 100


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_every_language_states_the_same_figures(code):
    """The numbers of the model, the trick and the text on how it is computed, in the order-free sum of each language."""

    def figures(name: str) -> list[str]:
        text = " ".join(words(name)[part][key] for part, key in spots).replace("²", "")
        return sorted(re.sub(r"(\d),(\d)", r"\1.\2", found) for found in re.findall(r"\d+(?:[.,]\d+)?", text))

    parts = {part: words("en")[part] for part in ("model", "computed", "sweet")}
    # Hungarian writes the sixty times out as a word there.
    apart = {("sweet", "best")}
    spots = [(part, key) for part in parts for key in parts[part] if (part, key) not in apart]
    assert figures(code) == figures("en")
