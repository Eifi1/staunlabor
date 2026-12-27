"""Saturn's rings: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the edges' speeds and rounds for pieces and for a disc, how far the
painted line winds up, the model's thickness beside a sheet of paper, a piece's way up and down, the knocks that flatten a tilted path;
the path up and down against a step-by-step flight round Saturn; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import json
import math
from dataclasses import replace
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import saturn_rings as e
from staunlabor.domain.experiments import saturnrings_figures

pytestmark = pytest.mark.unit

PAGE = e.Setup()
DISC = replace(PAGE, kind="disc")
LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/saturnrings"
#: Keeler (1895): of fifty of the sharpest lines five leaned as the ball's; p. 422. The ring's mean speed and its error, km/s; p. 425.
LINES, LEANED_LIKE_THE_BALL = 50, 5
KEELER_KM_S = (18.0, 0.3)
#: Heißelmann, Blum, Fraser and Wolling (arXiv:0908.3424), abstract: how fast the ice balls met whose mean ε is 0.45.
LABORATORY_CM_S = (6, 22)
#: Wikipedia, "Rings of Saturn": Maxwell's year, Galileo's, the latest crossing, the years between two, the B ring's edge, km.
MAXWELL, GALILEO, LATEST, BETWEEN, STICKS_OUT_KM = 1859, 1612, 2025, (13, 15), 2.5


def test_the_page_opens_on_pieces_seen_aslant():
    f = saturnrings_figures(PAGE)
    assert (PAGE.kind, PAGE.radius_km, PAGE.look_deg, PAGE.thick_m, PAGE.model_km) == (
        "pieces",
        110_000.0,
        27.0,
        10.0,
        1.0,
    )
    assert (f"{f.speed_km_s:.1f}", f"{f.round_h:.1f}", f"{f.sight_km_s:.1f}") == ("18.6", "10.3", "16.5")


def test_the_inner_edge_goes_round_faster_and_a_disc_s_outer_edge_would():
    f, d = saturnrings_figures(PAGE), saturnrings_figures(DISC)
    assert (f"{f.inner_km_s:.1f}", f"{f.outer_km_s:.1f}") == ("22.5", "16.7")
    assert (f"{d.inner_km_s:.1f}", f"{d.outer_km_s:.1f}") == ("13.4", "24.5")
    rounds = [360 / e.turned_deg("pieces", r, 1) for r in (e.INNER_KM, e.OUTER_KM)]
    assert [f"{hours:.1f}" for hours in rounds] == ["5.8", "14.3"]
    # Kepler's third law, and one period for all of the disc.
    assert (rounds[1] / rounds[0]) ** 2 == pytest.approx((e.OUTER_KM / e.INNER_KM) ** 3)
    assert (
        e.turned_deg("disc", e.INNER_KM, 5)
        == e.turned_deg("disc", e.OUTER_KM, 5)
        == e.turned_deg("pieces", e.MIDDLE_KM, 5)
    )


def test_at_a_disc_s_outer_edge_gravity_gives_46_per_cent_of_the_force():
    out = 1000 * e.OUTER_KM
    speed = 1000 * saturnrings_figures(DISC).outer_km_s
    assert f"{100 * (e.GM / out**2) / (speed**2 / out):.0f}" == "46"


def test_after_48_hours_the_line_is_wound_up_by_five_rounds_and_a_disc_s_not_at_all():
    assert e.LAST_H == 48
    assert f"{saturnrings_figures(PAGE).ahead_rounds:.1f}" == "5.0"
    assert saturnrings_figures(DISC).ahead_rounds == 0


def test_a_ring_shrunk_to_a_kilometre_is_thinner_than_paper_where_it_is_10_m_thick_and_like_paper_where_it_is_30():
    assert 2 * e.OUTER_KM == 273_560
    f = saturnrings_figures(PAGE)
    assert f"{f.model_mm:.2f}" == "0.04" and f.model_mm < e.PAPER_MM / 2
    assert f"{f.paper_km:.1f}" == "2.7"
    assert f"{saturnrings_figures(replace(PAGE, thick_m=30.0)).model_mm:.1f}" == f"{e.PAPER_MM:.1f}" == "0.1"
    assert saturnrings_figures(replace(PAGE, model_km=f.paper_km)).model_mm == pytest.approx(e.PAPER_MM)


def test_from_its_edge_the_ring_has_no_height_and_looks_like_a_sheet_s_edge_far_off():
    f = saturnrings_figures(replace(PAGE, look_deg=0.0))
    assert f.opening_km == 0 and f.sight_km_s == f.speed_km_s
    # The same angle: 10 m from Saturn's nearest, 0.1 mm from there.
    assert pytest.approx(1e-4 / (1000 * f.sheet_from_km)) == 10 / (1000 * e.NEAREST_KM)
    assert f.sheet_from_km == pytest.approx(12_055)
    above = saturnrings_figures(replace(PAGE, look_deg=90.0))
    assert above.opening_km == pytest.approx(273_560) and above.sight_km_s == pytest.approx(0, abs=1e-12)


def test_a_piece_goes_up_and_down_at_a_millimetre_a_second_22_million_times_slower_than_ahead():
    f = saturnrings_figures(PAGE)
    assert f"{f.bob_mm_s:.2f}" == "0.84"
    assert f"{1e6 * f.speed_km_s / f.bob_mm_s / 1e6:.0f}" == "22"


def test_a_tilted_path_crosses_the_plane_at_the_speed_stated():
    """The flight round Saturn in small steps, from the highest point 1000 km over the plane; at the crossing, the speed across."""
    r, high = 1.1e8, 1e6
    x, z, vy = math.sqrt(r**2 - high**2), high, math.sqrt(e.GM / r)
    y, vx, vz, dt = 0.0, 0.0, 0.0, 1.0

    def pull(x: float, y: float, z: float) -> tuple[float, float, float]:
        k = -e.GM / (x * x + y * y + z * z) ** 1.5
        return k * x, k * y, k * z

    a = pull(x, y, z)
    while z > 0:
        vx, vy, vz = vx + a[0] * dt / 2, vy + a[1] * dt / 2, vz + a[2] * dt / 2
        x, y, z = x + vx * dt, y + vy * dt, z + vz * dt
        a = pull(x, y, z)
        vx, vy, vz = vx + a[0] * dt / 2, vy + a[1] * dt / 2, vz + a[2] * dt / 2
    per_metre = saturnrings_figures(PAGE).bob_mm_s / 1000 / (PAGE.thick_m / 2)
    assert -vz == pytest.approx(per_metre * high, rel=1e-4)


def test_each_knock_leaves_45_per_cent_of_the_height():
    assert e.BOUNCE == 0.45
    assert (
        e.height_share(90) == 1
        and e.height_share(270) == pytest.approx(0.45)
        and e.height_share(450) == pytest.approx(0.45**2)
    )
    # Two equal balls, w against -w: common speed naught, 45 % of 2w is left between them, so each goes off with 0.45 w.
    w = 1.0
    apart = e.BOUNCE * 2 * w
    assert apart / 2 == e.BOUNCE * w


def test_17_head_on_knocks_take_a_path_tilted_by_a_degree_into_the_ring():
    f = saturnrings_figures(PAGE)
    start = 1000 * PAGE.radius_km * math.sin(math.radians(e.TILT_DEG))
    assert e.TILT_DEG == 1 and round(start / 1e4) * 10 == 1920
    assert f.knocks == 17 == math.ceil(math.log(start / 5) / math.log(1 / 0.45))
    assert start * 0.45**17 <= 5 < start * 0.45**16


def test_from_a_degree_the_first_knock_is_far_faster_than_the_laboratory_s():
    meet_m_s = 2 * 1000 * saturnrings_figures(PAGE).speed_km_s * math.sin(math.radians(e.TILT_DEG))
    assert f"{round(meet_m_s, -1):.0f}" == "650"
    assert meet_m_s > 1000 * LABORATORY_CM_S[1] / 100


def test_the_thickness_runs_from_the_c_ring_s_5_m_to_the_a_ring_s_30():
    assert e.THICK_M == (5.0, 30.0) and e.LOOK_DEG == (0.0, 90.0)


def test_keeler_s_mean_speed_is_the_page_s_within_a_little_more_than_his_error():
    mean, error = KEELER_KM_S
    off = saturnrings_figures(replace(PAGE, radius_km=112_500.0)).speed_km_s - mean
    assert error < off < 1.3 * error


def test_every_language_has_the_page_s_figures():
    paths = sorted(LOCALES.glob("*.json"))
    assert len(paths) == 7
    figures = [
        *["22.5", "16.7", "5.8", "14.3", "24.5", "13.4", "0.84", "18.6", "0.04", "2.7", "5.0", "1920", "181"],
        "110 000",
        "273 560",
        "46",
        "45",
        "17",
        "22 ",
        f"{KEELER_KM_S[0]} ± {KEELER_KM_S[1]}",
    ]
    figures += [str(year) for year in (MAXWELL, GALILEO, LATEST, *BETWEEN)] + [str(STICKS_OUT_KM)]
    for path in paths:
        words = json.loads(path.read_text(encoding="utf-8"))["experiments"]["saturnrings"]
        text = json.dumps(words, ensure_ascii=False).replace("\u00a0", " ").replace(",", ".")
        for figure in figures:
            if figure == "22 " and path.stem == "zh":
                figure = "2200"  # 22 million is 2200 ten thousands
            assert figure in text, (path.stem, figure)
        stirred = words["sweet"]["stirred"].replace("\u00a0", " ")
        for figure in ("45 %", "17", "650 m/s", f"{LABORATORY_CM_S[1]} cm/s", str(LABORATORY_CM_S[0])):
            assert figure in stirred, (path.stem, figure)
    german = json.loads((LOCALES / "de-CH.json").read_text(encoding="utf-8"))["experiments"]["saturnrings"]
    assert (
        (LINES, LEANED_LIKE_THE_BALL) == (50, 5)
        and "fünfzig" in german["model"]["keeler"]
        and "nur fünf" in german["model"]["keeler"]
    )


def test_what_does_not_exist_is_refused():
    refused = (
        ({"kind": "gas"}, "pieces or one disc"),
        ({"radius_km": 74_999.0}, "75,000 to 136,500"),
        ({"radius_km": math.nan}, "75,000 to 136,500"),
        ({"look_deg": 91.0}, "0 to 90 degrees"),
        ({"thick_m": 4.0}, "5 to 30 m thick"),
        ({"model_km": 0.0}, "0.1 to 3 km wide"),
    )
    for change, says in refused:
        with pytest.raises(ValueError, match=says):
            replace(PAGE, **change)


def test_the_checks_hold_and_their_words_have_their_figures():
    found = {result.key: result for result in results("saturnrings")}
    assert list(found) == ["measured", "inner", "daphnis", "disc", "bob", "paper"]
    assert [key for key, result in found.items() if result.derived] == ["disc", "bob", "paper"]
    for result in found.values():
        assert result.deviation <= result.tolerance, result.key
    assert f"{found['measured'].measured:.1f}" == "18.4"
    assert f"{100 * found['inner'].deviation:.0f}" == "2" and f"{100 * found['daphnis'].deviation:.2f}" == "0.25"
    assert (f"{found['disc'].expected:.2f}", f"{found['bob'].expected:.2f}", f"{found['paper'].expected:.4f}") == (
        "24.51",
        "0.97",
        "2.7356",
    )
    assert e.MIDDLE_KM == 105_719 and f"{e.OUTER_KM / e.MIDDLE_KM:.3f}" == "1.294"
    assert (
        f"{e.speed_km_s('pieces', e.MIDDLE_KM):.2f}" == "18.94"
        and f"{e.speed_km_s('pieces', 100_000.0):.2f}" == "19.48"
    )
