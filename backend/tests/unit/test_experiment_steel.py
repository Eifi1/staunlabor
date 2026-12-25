"""Hard by quenching (``steel_hardening.py``): the series against a plate cooled in small steps, the sum against pearlite
grown step by step, the bureau's bars and plates of 1925, the lecture's hardnesses, and every figure the page's texts
state."""

from __future__ import annotations

import math
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.steel import CASES
from staunlabor.domain.experiments import steel_hardening as engine
from staunlabor.domain.experiments.steel_hardening import (
    LAYERS,
    MARTENSITE_C,
    Blade,
    critical_rate,
    figures,
    hardness_hrc,
    held_s,
    history,
    martensite_share,
    middle_at_s,
    middle_hrc,
    pearlite_share,
    rate_s,
    sigmoid,
    temp_c,
)
from tests.unit.written_files import words_of

PAGE = Blade()
THICK = Blade("water", 25.0)
#: What the texts take from a source: the heat at which steel turns a light straw, °C (Wikipedia, "Tempering (metallurgy)":
#: "Light-straw – 205 °C").
STRAW_C = 205
OIL, AIR, FURNACE = Blade("oil"), Blade("air"), Blade("furnace")


def by_small_steps(blade: Blade, until_s: float, cells: int = 60) -> tuple[float, float]:
    """The middle's and the face's temperature, the half plate cut into cells that pass heat to their neighbours."""
    dx = blade.thickness_mm / 2000 / cells
    k, capacity, h = engine.CONDUCTIVITY, engine.CAPACITY, engine.TRANSFER[blade.medium]
    steps = math.ceil(until_s / (0.4 * dx * dx * capacity / k))
    dt = until_s / steps
    at = [engine.START_C] * (cells + 1)
    for _ in range(steps):
        flow = [k * (at[i] - at[i + 1]) / dx for i in range(cells)] + [h * (at[cells] - engine.BATH_C)]
        half = capacity * dx / 2
        at = [
            at[0] - dt * flow[0] / half,
            *(at[i] + dt * (flow[i - 1] - flow[i]) / (2 * half) for i in range(1, cells)),
            at[cells] + dt * (flow[cells - 1] - flow[cells]) / half,
        ]
    return at[0], at[cells]


@pytest.mark.parametrize(("blade", "until_s"), [(PAGE, 1.0), (THICK, 9.0), (replace(OIL, thickness_mm=8.0), 6.0)])
def test_the_series_is_the_plate_cooled_in_small_steps(blade, until_s):
    middle, face = by_small_steps(blade, until_s)
    assert temp_c(blade, 0.0, until_s) == pytest.approx(middle, abs=0.3)
    assert temp_c(blade, 1.0, until_s) == pytest.approx(face, abs=0.3)


def test_the_cooling_starts_everywhere_at_the_start_and_only_falls():
    for blade in (PAGE, THICK, AIR, FURNACE):
        whole = history(blade)
        assert whole.temps[0][0] == pytest.approx(engine.START_C, abs=2.0)
        assert whole.temps[0][-1] == pytest.approx(engine.BATH_C + 1, abs=1e-6)
        for layer in whole.temps:
            assert all(b <= a + 1e-6 for a, b in pairwise(layer))
        for inner, outer in pairwise(whole.temps):
            assert all(b <= a + 1e-6 for a, b in zip(inner, outer, strict=True)), "the middle is never the colder"
    assert temp_c(PAGE, 1.0, 0.0) == engine.START_C
    assert temp_c(FURNACE, 0.0, 1e9) == engine.BATH_C


def test_the_rate_in_the_middle_is_the_slope_of_its_cooling():
    for blade in (PAGE, THICK, AIR):
        t = middle_at_s(blade, 720.0)
        step = t * 1e-4
        slope = (temp_c(blade, 0.0, t - step) - temp_c(blade, 0.0, t + step)) / (2 * step)
        assert engine.middle_rate(blade) == pytest.approx(slope, rel=1e-5)


def test_the_one_sum_is_pearlite_grown_moment_by_moment():
    """Grown by dX = dt/(τ₁·S'(X)) once the first per cent is there: the sum's other face."""
    whole = history(replace(OIL, thickness_mm=5.4), 0)
    total, x = 0.0, 0.0
    parts = 40
    for (t0, a), (t1, b) in zip(
        zip(whole.times, whole.temps[0], strict=True),
        zip(whole.times[1:], whole.temps[0][1:], strict=True),
        strict=False,
    ):
        dt = (t1 - t0) / parts
        for k in range(parts):
            pace = rate_s(a + (b - a) * (k + 0.5) / parts)
            total += pace * dt
            if x == 0.0 and total >= sigmoid(0.01):
                x = 0.01
            elif x > 0.0:

                def grown(at: float, pace: float = pace, dt: float = dt) -> float:
                    return pace * dt * at ** (0.4 * (1 - at)) * (1 - at) ** (0.4 * at)

                x += grown(x + grown(x) / 2)
    assert x == pytest.approx(pearlite_share(whole.sums[0][-1]), abs=0.005)
    assert 0.4 < x < 0.6


def test_the_table_and_its_way_back_agree():
    for share in (0.01, 0.1, 0.5, 0.9, 0.999):
        assert pearlite_share(sigmoid(share) + 1e-12) == pytest.approx(share, abs=1e-5)
    assert pearlite_share(sigmoid(0.01) * 0.999) == 0.0
    assert pearlite_share(1e6) == 1.0


def test_pearlite_forms_fastest_in_between():
    fastest = max(range(200, 727), key=lambda at: rate_s(float(at)))
    assert fastest == 572
    assert (rate_s(727.0), rate_s(900.0)) == (0.0, 0.0)
    assert round(held_s(0.01, 572.0), 2) == 0.47
    assert round(held_s(0.99, 572.0), 1) == 8.7
    assert [round(held_s(0.01, at)) for at in (700.0, 300.0)] == [10, 53]


def test_an_even_cooling_at_the_critical_rate_leaves_one_per_cent():
    for share in (0.01, 0.5):
        pace = critical_rate(share)
        steps = 40_000
        total = sum(rate_s(727 - 527 * (k + 0.5) / steps) for k in range(steps)) * 527 / steps / pace
        assert total == pytest.approx(sigmoid(share), rel=1e-4)
    f = figures(PAGE)
    assert (round(f.critical_k_s), round(f.half_k_s)) == (392, 40)
    # More manganese: the factor grows, the rate falls by as much.
    assert f.critical_k_s * math.exp(-4.36 * 0.15) == pytest.approx(204, abs=0.5)


def test_martensite_waits_for_its_temperature_and_leaves_some_austenite():
    assert pytest.approx(199.3, abs=0.05) == MARTENSITE_C
    assert martensite_share(0.0, 200.0) == 0.0
    assert martensite_share(1.0, 20.0) == 0.0
    assert 100 * (1 - martensite_share(0.0, 20.0)) == pytest.approx(14, abs=0.1)
    assert martensite_share(0.4, 20.0) == pytest.approx(0.6 * martensite_share(0.0, 20.0))


def test_the_hardness_goes_through_the_lectures_three_values():
    assert hardness_hrc(0.0, 300.0) == pytest.approx(64, abs=0.05)
    assert hardness_hrc(1.0, 1 / 60) == pytest.approx(15, abs=0.1)
    assert hardness_hrc(1.0, 1.9) == pytest.approx(32.5, abs=0.1)
    # Never beyond 400 HV, however fast the pearlite formed.
    assert hardness_hrc(1.0, 1e3) == hardness_hrc(1.0, 1e4) < 41
    assert figures(Blade("air", 10.0)).middle_k_s == pytest.approx(1.9, abs=0.02)


def test_the_blade_of_four_millimetres_as_the_page_tells_it():
    assert [round(figures(b).hrc[0]) for b in (PAGE, OIL, AIR, FURNACE)] == [64, 59, 35, 15]
    f = figures(PAGE)
    assert round(f.hrc[LAYERS]) == 64
    assert f.pearlite[0] < 0.03
    assert f.hard_mm == pytest.approx(2.0)
    assert history(FURNACE, 0).times[-1] / 3600 == pytest.approx(14, abs=0.3)
    assert len(f.hrc) == 13


def test_the_thick_plate_gets_a_hard_skin_only():
    f = figures(THICK)
    assert (round(f.hrc[LAYERS]), round(f.hrc[0]), round(f.hard_mm, 1)) == (61, 41, 1.3)
    assert temp_c(THICK, 1.0, 9.0) == pytest.approx(325, abs=5)
    assert temp_c(THICK, 0.0, 9.0) == pytest.approx(710, abs=5)
    assert all(b <= a + 1e-9 for a, b in pairwise(f.pearlite))


def test_just_past_half_pearlite_the_middle_is_as_hard_as_just_before():
    """What the page's status rests on: neither "hard right through" before nor "a skin" after."""
    before, after = figures(Blade("water", 16.4)), figures(Blade("water", 16.6))
    assert [round(100 * f.pearlite[0]) for f in (before, after)] == [49, 51]
    assert [round(f.hrc[0]) for f in (before, after)] == [55, 55]
    assert (round(after.hrc[LAYERS]), round(after.hard_mm, 1)) == (61, 4.0)


@pytest.mark.parametrize(("medium", "half_mm"), [("water", 16.5), ("oil", 5.4)])
def test_how_thick_a_blade_may_be_to_harden_at_least_half_in_the_middle(medium, half_mm):
    assert figures(Blade(medium, half_mm - 0.1)).pearlite[0] < 0.5 < figures(Blade(medium, half_mm + 0.1)).pearlite[0]


def test_a_thicker_blade_is_never_harder_in_the_middle():
    for medium in engine.MEDIA:
        run = [middle_hrc(medium, mm) for mm in (1.0, 2.0, 4.0, 8.0, 16.0, 25.0, 40.0)]
        assert all(b <= a + 1e-9 for a, b in pairwise(run)), medium
        assert middle_hrc(medium, 8.0) == figures(Blade(medium, 8.0)).hrc[0]


def test_air_and_oil_cool_about_as_the_bureaus_bars():
    """French and Klopsch 1925, table 2: bars by their surface per volume, in a plate's thickness."""
    for per_inch, air in ((6.08, 2.37), (4.5, 1.77), (3.6, 1.36), (3.0, 1.07)):
        assert figures(Blade("air", 2 / per_inch * 25.4)).middle_k_s == pytest.approx(air, rel=0.06)
    for per_inch, oil in ((6.08, 37.0), (4.5, 23.5), (3.6, 18.5), (3.0, 12.8)):
        assert figures(Blade("oil", 2 / per_inch * 25.4)).middle_k_s == pytest.approx(oil, rel=0.26)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"medium": "lava"}, "in oil or in water"),
        ({"thickness_mm": 0.9}, "1 to 40 mm"),
        ({"thickness_mm": 41.0}, "1 to 40 mm"),
        ({"thickness_mm": math.nan}, "1 to 40 mm"),
    ],
)
def test_a_blade_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("t_s", [-1.0, math.nan])
def test_the_clock_does_not_run_back(t_s):
    with pytest.raises(ValueError, match="starts at naught"):
        temp_c(PAGE, 0.0, t_s)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_figures_in_the_texts():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert values["critical"][0] == pytest.approx(430, abs=2)
    assert values["critical"][1] == pytest.approx(392, abs=0.5)
    assert values["plate"][1] == pytest.approx(27.6, abs=0.05)
    assert values["half"][1] == pytest.approx(55.3, abs=0.05)
    assert values["left"][1] == pytest.approx(13.9, abs=0.05)
    assert values["held"][0] == pytest.approx(4.78, abs=0.005)
    assert next(c for c in CASES if c.key == "bar").setting["thickness_mm"] == pytest.approx(8.4, abs=0.05)
    # The steps worked out in the derived cases.
    assert round(423 * 0.76, 1) == 321.5
    assert round(30.4 * 0.6, 1) == 18.2
    assert engine.FACTOR == pytest.approx(math.exp(1.585), rel=1e-3) == pytest.approx(4.88, abs=0.005)
    assert 1 / (rate_s(550.0) * engine.FACTOR) == pytest.approx(1 / 1.05, abs=0.005)
    assert 1 / rate_s(550.0) == pytest.approx(4.66, abs=0.005)
    assert sigmoid(0.5) == pytest.approx(1.026, abs=0.0005)
    diffusivity = engine.CONDUCTIVITY / engine.CAPACITY
    assert diffusivity == pytest.approx(5.35e-6, abs=5e-9)


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language, comma):
    words = words_of(language)["experiments"]["steel"]

    def stated(text: str, *numbers: str) -> None:
        for number in numbers:
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["sweet"]["thick"], "25", "325", "710", "16.5", "5.4")
    stated(words["sweet"]["price"], "64", "59", "35", "14", "15")
    stated(words["model"]["nose"], "572", "0.47", "8.7", "700", "10", "300", "53")
    stated(words["model"]["critical"], "392", "40", "0.6", "0.75", "204")
    stated(words["model"]["snap"], "199")
    stated(words["model"]["left"], "14", "6", "10")
    stated(words["model"]["scale"], "64", "15", "32.5", "400")
    stated(words["model"]["temper"], str(STRAW_C))
    stated(words["computed"]["numbers"], "5000", "1100", "70", "1925", "13", "280")
    stated(words["play"]["status"]["soft"], "64")
    stated(words["play"]["status"]["part"], "64")
