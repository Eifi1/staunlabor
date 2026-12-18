"""Floating on air: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the page's
puck, 6 cm, 15 g, 5 mm, on the table at 150 Pa, needing 52.0 Pa; a sheet of
office paper's 0.78 Pa, under a pascal; the coin-like disc's 169 Pa, too much
for 150 Pa and floating at 300 Pa 0.10 mm high; the holes' open share of
0.28 %; the air under the puck, 2.2 cm/s and 3.7 litres a minute; its 0.22 mm,
the film holding 97 % of the pressure, the rim's 1.5 m/s; 103 Pa under its
middle; the paper's 3.0 mm and 69 %; the glide's 64 s, 47.5 m, a tenth of the
speed after 116 s, against 17 cm and 0.34 s on the bare table, the drag 106
times weaker at 1 m/s and over 18 000 times at 1 cm/s; the film and the air in
front alike at 1.3 m/s; from 3 m/s 99.6 m; the momentum drag left out, at most
20 % and 84 % shorter; a slope of 1.6 mm a metre; the air's 18.2 µPa·s; at
300 Pa 0.26 mm and 53.7 m. And the model's own equations: the gap's root, the
film's pressure as plane Poiseuille flow, the glide's closed form against its
equation of motion; the refusals; the checks and the figures their words state.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import air_cushion as hover
from staunlabor.domain.experiments import hover_figures

pytestmark = pytest.mark.unit

PUCK, PAPER, COIN = hover.PUCK, hover.PAPER, hover.COIN
TABLE = hover.START_SUPPLY_PA
PUSH = hover.START_PUSH_M_S


def test_the_page_s_puck_is_6_cm_15_g_on_the_table_at_150_pa_pushed_at_1_m_s():
    assert (PUCK.diameter_m, PUCK.mass_kg, PUCK.thickness_m) == (0.06, 0.015, 0.005)
    assert hover.Disc() == PUCK
    assert TABLE == 150.0 and PUSH == 1.0


def test_only_the_weight_per_area_counts_the_puck_needs_52_pa_paper_under_a_pascal():
    assert f"{hover.cushion_pa(PUCK):.1f}" == "52.0"
    # The sheet: 80 g a square metre, so 0.78 Pa whatever its size; 28 cm across weighs 4.9 g.
    assert f"{hover.cushion_pa(PAPER):.2f}" == "0.78" and hover.cushion_pa(PAPER) < 1
    assert f"{PAPER.mass_kg * 1000:.1f}" == "4.9" and PAPER.diameter_m == 0.28
    wide = hover.Disc(diameter_m=0.5, mass_kg=0.08 * math.pi * 0.25**2, thickness_m=1e-4)
    assert hover.cushion_pa(wide) == pytest.approx(hover.cushion_pa(PAPER), rel=1e-12)


def test_the_coin_needs_169_pa_and_lies_at_150_pa_floats_0_10_mm_at_300_pa():
    assert f"{hover.cushion_pa(COIN):.0f}" == "169"
    assert not hover.lifts(COIN, TABLE) and hover.gap_m(COIN, TABLE) == 0.0
    assert hover.lifts(COIN, 300.0) and f"{hover.gap_m(COIN, 300.0) * 1000:.2f}" == "0.10"
    assert hover.lifts(PUCK, TABLE) and hover.lifts(PAPER, TABLE)


def test_the_air_is_the_sources_and_the_holes_open_0_28_percent_of_the_table():
    assert f"{hover.AIR_PA_S * 1e6:.1f}" == "18.2"
    assert hover.AIR_KG_M3 == 1.2041
    # The assumed rest: a sharp-edged hole's 0.61, the bare table's 0.3, a blunt rim's 1.
    assert (hover.HOLE_CD, hover.FRICTION, hover.FRONT_CD) == (0.61, 0.3, 1.0)
    assert f"{hover.open_share() * 100:.2f}" == "0.28"
    assert hover.open_share() == pytest.approx(math.pi * 0.0015**2 / 4 / 0.025**2, rel=1e-15)


def test_the_table_lets_in_2_2_cm_s_under_the_puck_3_7_litres_a_minute():
    f = hover_figures(PUCK, TABLE, PUSH)
    assert f"{f.feed_m_s * 100:.1f}" == "2.2"
    assert f"{f.flow_l_min:.1f}" == "3.7"
    # As much as the holes under it let through one by one: 4.5 holes of 1.5 mm.
    holes = hover.area_m2(PUCK) / 0.025**2
    per_hole = 0.61 * math.pi * 0.0015**2 / 4 * math.sqrt(2 * (TABLE - f.cushion_pa) / 1.2041)
    assert f.flow_l_min / 60_000 == pytest.approx(holes * per_hole, rel=1e-12)
    # Where the cushion is as high as the table's pressure, no air comes in.
    assert hover.feed_m_s(TABLE, TABLE) == 0.0 and hover.feed_m_s(TABLE, 200.0) == 0.0


def test_the_puck_floats_0_22_mm_high_the_film_holding_97_percent_of_the_pressure():
    f = hover_figures(PUCK, TABLE, PUSH)
    assert f"{f.gap_m * 1000:.2f}" == "0.22"
    assert f"{100 * f.film_pa / f.cushion_pa:.0f}" == "97"
    assert f"{f.film_pa:.1f}" == "50.7" and f"{f.exit_pa:.1f}" == "1.4"
    assert f"{f.rim_speed_m_s:.1f}" == "1.5"
    # The two shares carry the disc.
    assert f.film_pa + f.exit_pa == pytest.approx(f.cushion_pa, rel=1e-12)
    # Under its middle twice the film's mean and the rim's share: 103 Pa, less than the table's 150.
    assert f"{hover.pressure_pa(PUCK, TABLE, 0.0):.0f}" == "103"
    assert hover.pressure_pa(PUCK, TABLE, 1.0) == pytest.approx(f.exit_pa, rel=1e-12)


def test_the_paper_floats_3_0_mm_high_the_film_holding_69_percent():
    f = hover_figures(PAPER, TABLE, PUSH)
    assert f"{f.gap_m * 1000:.1f}" == "3.0"
    assert f"{100 * f.film_pa / f.cushion_pa:.0f}" == "69"


def test_the_gap_is_the_one_root_of_its_equation():
    for disc, table in ((PUCK, TABLE), (PAPER, TABLE), (COIN, 300.0), (PUCK, 2000.0), (PAPER, 1.0)):
        h = hover.gap_m(disc, table)
        q = hover.feed_m_s(table, hover.cushion_pa(disc))
        r = disc.diameter_m / 2

        def carried(gap: float, q: float = q, r: float = r, d: hover.Disc = disc) -> float:
            rim = q * math.pi * r * r / (math.pi * d.diameter_m * gap)
            return 1.2041 / 2 * rim**2 + 1.5 * hover.AIR_PA_S * q * r * r / gap**3

        assert carried(h) == pytest.approx(hover.cushion_pa(disc), rel=1e-12)
        # A hair lower holds more than the disc needs, a hair higher less: both losses fall as h grows.
        assert carried(h * 0.999) > hover.cushion_pa(disc) > carried(h * 1.001)


def test_more_air_lifts_the_puck_higher_and_it_glides_further_0_26_mm_53_7_m_at_300_pa():
    f = hover_figures(PUCK, 300.0, PUSH)
    assert f"{f.gap_m * 1000:.2f}" == "0.26" and f"{f.glide_m:.1f}" == "53.7"
    gaps = [hover.gap_m(PUCK, p) for p in (60.0, 100.0, 150.0, 300.0, 1000.0, 2000.0)]
    assert gaps == sorted(gaps)
    # Just above what it needs it lifts less than a fifth as high: the film grows as the air's root's cube root.
    assert hover.gap_m(PUCK, hover.cushion_pa(PUCK) * 1.0001) < hover.gap_m(PUCK, TABLE) / 5


def test_the_film_s_pressure_is_plane_poiseuille_flow_ring_by_ring():
    """``dp/dr = −G`` with ``G = 12μ·(q·r/2)/h³``: the air crossing the ring at
    ``r`` by plane Poiseuille flow; and the mean over the disc the film's share
    and the rim's."""
    f = hover_figures(PUCK, TABLE, PUSH)
    r = PUCK.diameter_m / 2
    step = 1e-4
    for share in (0.2, 0.5, 0.9):
        slope = (hover.pressure_pa(PUCK, TABLE, share + step) - hover.pressure_pa(PUCK, TABLE, share - step)) / (
            2 * step * r
        )
        flow = f.feed_m_s * share * r / 2
        assert -slope == pytest.approx(12 * hover.AIR_PA_S * flow / f.gap_m**3, rel=1e-6)
    rings = 20_000
    mean = sum(hover.pressure_pa(PUCK, TABLE, (i + 0.5) / rings) * 2 * (i + 0.5) / rings / rings for i in range(rings))
    assert mean == pytest.approx(f.cushion_pa, rel=1e-8)


def test_the_glide_s_closed_form_solves_its_equation_of_motion():
    k, c, m = hover.film_n_s_m(PUCK, TABLE), hover.front_kg_m(PUCK), PUCK.mass_kg
    assert hover.glide_m(PUCK, TABLE, PUSH, 0.0) == 0.0 and hover.glide_speed_m_s(PUCK, TABLE, PUSH, 0.0) == PUSH
    dt = 1e-3
    for t in (0.5, 10.0, 60.0, 300.0):
        v = hover.glide_speed_m_s(PUCK, TABLE, PUSH, t)
        dx = (hover.glide_m(PUCK, TABLE, PUSH, t + dt) - hover.glide_m(PUCK, TABLE, PUSH, t - dt)) / (2 * dt)
        dv = (hover.glide_speed_m_s(PUCK, TABLE, PUSH, t + dt) - hover.glide_speed_m_s(PUCK, TABLE, PUSH, t - dt)) / (
            2 * dt
        )
        assert dx == pytest.approx(v, rel=1e-6)
        assert m * dv == pytest.approx(-(k * v + c * v * v), rel=1e-5)
    # On for ever, to the total.
    total = hover.glide_total_m(PUCK, TABLE, PUSH)
    assert hover.glide_m(PUCK, TABLE, PUSH, 1e5) == pytest.approx(total, rel=1e-12)


def test_pushed_at_1_m_s_the_puck_glides_47_5_m_where_the_bare_table_stops_it_after_17_cm():
    f = hover_figures(PUCK, TABLE, PUSH)
    assert f"{f.tau_s:.0f}" == "64" and f"{f.glide_m:.1f}" == "47.5" and f"{f.tenth_s:.0f}" == "116"
    assert hover.glide_speed_m_s(PUCK, TABLE, PUSH, f.tenth_s) == pytest.approx(PUSH / 10, rel=1e-12)
    assert f"{f.slide_m * 100:.0f}" == "17" and f"{f.slide_s:.2f}" == "0.34"
    assert hover.slide_at(PUSH, f.slide_s * 2) == hover.Motion(x_m=f.slide_m, v_m_s=0.0)
    # The cushion's drag at 1 m/s, 0.41 mN, against the friction's 44 mN: 106 times weaker.
    assert f"{f.cushion_n * 1000:.2f}" == "0.41" and f"{f.friction_n * 1000:.0f}" == "44"
    assert f"{f.weaker:.0f}" == "106"
    slow = hover.drags(PUCK, TABLE, 0.01)
    assert slow.friction_n / slow.cushion_n > 18_000
    # Without the air in front, the film alone: v₀·τ, 64 m.
    assert PUSH * f.tau_s == pytest.approx(PUCK.mass_kg * PUSH / hover.film_n_s_m(PUCK, TABLE), rel=1e-15)


def test_the_air_in_front_brakes_as_hard_as_the_film_at_1_3_m_s_from_3_m_s_it_glides_99_6_m():
    assert f"{hover.film_n_s_m(PUCK, TABLE) / hover.front_kg_m(PUCK):.1f}" == "1.3"
    at = hover.drags(PUCK, TABLE, hover.film_n_s_m(PUCK, TABLE) / hover.front_kg_m(PUCK))
    assert at.film_n == pytest.approx(at.front_n, rel=1e-12)
    fast = hover_figures(PUCK, TABLE, 3.0).glide_m
    assert f"{fast:.1f}" == "99.6" and f"{fast / hover_figures(PUCK, TABLE, PUSH).glide_m:.1f}" == "2.1"


def test_the_momentum_drag_left_out_would_shorten_the_glide_by_at_most_20_and_84_percent():
    f = hover_figures(PUCK, TABLE, PUSH)
    assert f"{100 * f.shorter:.0f}" == "20"
    assert f"{100 * hover_figures(PAPER, TABLE, PUSH).shorter:.0f}" == "84"
    # Leishman's ṁ·v at 1 m/s: 0.075 mN, the air's 3.7 L a minute brought to the puck's speed.
    assert f.momentum_n == pytest.approx(1.2041 * f.flow_l_min / 60_000 * PUSH, rel=1e-12)
    # A slope of 1.6 mm a metre pulls on the puck as hard as the film brakes it at 1 m/s.
    slope = hover.film_n_s_m(PUCK, TABLE) * PUSH / (PUCK.mass_kg * hover.G)
    assert f"{slope * 1000:.1f}" == "1.6"


def test_a_disc_too_heavy_for_the_table_lies_on_it_and_slides_as_on_the_bare_table():
    f = hover_figures(COIN, TABLE, PUSH)
    assert not f.lifts and f.gap_m == 0.0 and f.feed_m_s == 0.0 and f.flow_l_min == 0.0
    assert f.tau_s is None and f.glide_m is None and f.tenth_s is None and f.weaker is None and f.shorter is None
    assert hover.motion(COIN, TABLE, PUSH, 0.1) == hover.slide_at(PUSH, 0.1)
    assert hover.pressure_pa(COIN, TABLE, 0.5) == 0.0 and hover.film_pa(COIN, TABLE) == 0.0
    glided = hover.motion(PUCK, TABLE, PUSH, 10.0)
    assert glided.x_m == hover.glide_m(PUCK, TABLE, PUSH, 10.0)
    # Not pushed, nothing moves.
    still = hover_figures(PUCK, TABLE, 0.0)
    assert still.glide_m == 0.0 and still.tenth_s == 0.0 and still.weaker is None and still.shorter is None


def test_the_engine_refuses_what_no_table_can_be():
    with pytest.raises(ValueError, match="1 cm to 50 cm"):
        hover.Disc(diameter_m=0.6)
    with pytest.raises(ValueError, match=r"0\.1 g to 2 kg"):
        hover.Disc(mass_kg=0.0)
    with pytest.raises(ValueError, match=r"0\.05 mm to 5 cm"):
        hover.Disc(thickness_m=math.nan)
    with pytest.raises(ValueError, match="1 to 2000 Pa"):
        hover.lifts(PUCK, 0.5)
    with pytest.raises(ValueError, match="naught to 5 m/s"):
        hover_figures(PUCK, TABLE, 6.0)
    with pytest.raises(ValueError, match="from naught on"):
        hover.glide_m(PUCK, TABLE, PUSH, -1.0)
    with pytest.raises(ValueError, match="only a floating disc glides"):
        hover.glide_total_m(COIN, TABLE, PUSH)
    with pytest.raises(ValueError, match="naught to its rim"):
        hover.pressure_pa(PUCK, TABLE, 1.5)
    with pytest.raises(ValueError, match="naught or more"):
        hover.feed_m_s(TABLE, -1.0)
    with pytest.raises(ValueError, match="naught or more"):
        hover.drags(PUCK, TABLE, -1.0)


def test_the_six_checks_hold():
    found = results("hover")
    assert [r.key for r in found] == ["coin", "paper", "feed", "film", "slide", "glide"]
    for r in found:
        assert r.deviation <= r.tolerance, r.key
    assert [r.derived for r in found] == [False, False, False, True, False, True]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {r.key: r for r in results("hover")}
    assert f"{found['coin'].expected:.2f}" == "168.91"
    assert f"{found['paper'].expected:.5f}" == "0.78453"
    assert f"{found['feed'].expected * 100:.2f}" == "2.20"
    assert f"{150 - hover.cushion_pa(PUCK):.2f}" == "97.97"
    assert f"{found['film'].expected * 1000:.4f}" == "0.2202" and 1e-9 < found["film"].deviation < 2e-8
    assert f"{found['slide'].expected:.5f}" == "0.16995"
    assert f"{found['glide'].expected:.2f}" == "99.58"
    assert found["glide"].setting["push_m_s"] == 3.0
    assert found["coin"].setting["diameter_m"] == 0.031 and found["paper"].setting["diameter_m"] == 0.28
    for r in found.values():
        assert r.setting["supply_pa"] == 150.0
