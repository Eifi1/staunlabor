"""The old window pane's engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the measured melt against its equation, the frozen
glass's line between its two ends, what 800 years, a billion years and the age of the universe do to the foot, the
times and temperatures at which it would show; the pane's slices against their closed form; the refusals; the checks.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import glass_transition as glass
from staunlabor.domain.experiments import windowglass_figures as figures

pytestmark = pytest.mark.unit

#: The federal institute's table of Standard Glass 1, °C and Pa·s (the sheet has dPa·s).
MEASURED = {
    500: 1.02e14,
    600: 5.66e9,
    700: 9.88e6,
    800: 1.76e5,
    900: 1.12e4,
    1000: 1.49e3,
    1100: 319.0,
    1200: 93.2,
    1300: 34.1,
    1400: 14.8,
}
#: An atom's width, m (Wikipedia, "Angstrom": of that order); water's viscosity in a room, Pa·s (Physics FAQ).
ATOM_M = 1e-10
WATER_PA_S = 0.001
#: The abstract's flow down a wall: about 1 nm in a billion years; and the powers of ten it lies below the older estimate.
STUDY_M = 1e-9
STUDY_LOWER = 16


def at(temperature: float = 20.0, span: str = "cathedral", height: float = 1.0, cut: str = "even") -> glass.PaneFigures:
    return figures(glass.Pane(temperature, span, height, cut))


def log_of(temperature: float) -> float:
    return glass.log_viscosity(temperature)


def test_the_page_starts_with_an_even_pane_800_years_in_a_room():
    assert glass.Pane() == glass.Pane(20, "cathedral", 1.0, "even")
    assert glass.CUTS_MM == {"even": (4, 4), "foot": (3, 5), "head": (5, 3)}
    assert glass.SPANS_S["universe"] / glass.YEAR_S == pytest.approx(13.8e9)


def test_the_equation_gives_the_measured_melt_from_600_degrees_up():
    for t, eta in MEASURED.items():
        if t >= 600:
            assert 10 ** log_of(t) == pytest.approx(eta, rel=0.10), t
        if t >= 700:
            assert 10 ** log_of(t) == pytest.approx(eta, rel=0.031), t
    # At 500 °C it is nearly four times too tough: one reason the page uses it only above 537.5 °C.
    assert f"{10 ** glass.liquid_log(500) / MEASURED[500]:.1f}" == "3.7"
    # The glass measured there had settled; the frozen glass's line runs below it.
    assert log_of(500) < math.log10(MEASURED[500]) < glass.liquid_log(500)
    assert f"{1 - 10 ** log_of(600) / MEASURED[600]:.0%}" == "9%"


def test_the_viscosity_meets_at_537_5_degrees_and_falls_with_every_degree():
    assert log_of(537.5) == pytest.approx(log_of(537.5 - 1e-9), abs=1e-9)
    assert f"{log_of(537.5):.1f}" == "12.4"
    assert log_of(20) == pytest.approx(24, abs=1e-12)
    logs = [log_of(t) for t in range(20, 801)]
    assert all(cold > warm for cold, warm in pairwise(logs))
    # From 700 °C to a room: seventeen powers of ten. A room's glass against water: twenty-seven.
    assert f"{log_of(20) - log_of(700):.0f}" == "17"
    assert f"{log_of(20) - math.log10(WATER_PA_S):.0f}" == "27"
    # The liquid's equation alone runs past the room's 10²⁴ long before the room.
    assert glass.liquid_log(420) > 22
    assert glass.liquid_log(410) > 24 > log_of(410)


def test_in_800_years_the_foot_gains_far_less_than_an_atom():
    f = at()
    assert f.gain_m is not None
    assert f"{f.gain_m * 1e12:.2f}" == "0.41"
    assert f"{ATOM_M / f.gain_m:.0f}" == "244"
    assert f"{f.pressure_pa / 1000:.1f}" == "24.4"
    # However it was cut, its foot gains the same: the same weight stands on it.
    for cut in ("foot", "head"):
        assert at(cut=cut).gain_m == pytest.approx(f.gain_m, rel=1e-6)


def test_a_billion_years_and_the_age_of_the_universe_give_thousandths_of_a_millimetre():
    billion, universe = at(span="billion").gain_m, at(span="universe").gain_m
    assert billion is not None and universe is not None
    assert f"{billion * 1e6:.1f} {universe * 1e6:.0f}" == "0.5 7"
    # A layer as thick as the pane running down a wall, by the textbook's ρgd²/(2η), at both ends of the study's
    # range: about its 1 nm.
    film = [
        glass.DENSITY_KG_M3 * glass.G_M_S2 * 0.004**2 / (2 * 10**power) * 1e9 * glass.YEAR_S * 1e9 for power in (24, 25)
    ]
    assert f"{film[0]:.0f} {film[1]:.1f}" == "6 0.6"
    assert film[1] < STUDY_M * 1e9 < film[0] < billion * 1e9
    assert STUDY_LOWER == 16


def test_when_and_where_a_foot_a_tenth_thicker_would_show():
    room = at()
    years = room.noticed_s / glass.YEAR_S
    assert f"{years / 1e9:.0f}" == "819"
    assert f"{room.noticed_s / glass.SPANS_S['universe']:.0f}" == "59"
    # As the prose rounds them: some 820 thousand million years, almost 60 ages of the universe.
    assert round(years / 1e9, -1) == 820
    assert f"{at(100).noticed_s / glass.YEAR_S / 1e6:.0f}" == "101"
    assert f"{at(300).noticed_s / glass.YEAR_S:.0f}" == "1013"
    assert f"{at(600).noticed_s / 3600:.0f} {at(700).noticed_s / 60:.1f}" == "37 4.2"
    seen = {span: at(span=span).noticed_c for span in glass.SPANS_S}
    assert {span: f"{t:.0f}" for span, t in seen.items()} == {
        "hour": "651",
        "year": "543",
        "cathedral": "306",
        "billion": "76",
        "universe": "52",
    }
    # 800 years need 10¹⁵ Pa·s; a room's glass is a thousand million times tougher.
    needed = log_of(seen["cathedral"])
    assert f"{needed:.1f} {24 - needed:.1f}" == "15.0 9.0"
    # The temperature named is the one at which the time chosen is just enough.
    for span in ("cathedral", "universe", "hour"):
        assert at(seen[span], span).noticed_s == pytest.approx(glass.SPANS_S[span], rel=1e-9)


def test_the_slices_add_up_to_their_closed_form_and_keep_the_glass():
    f = at(695, "hour")
    assert f.gain_m is not None and f.lost_m is not None
    k = f.pressure_pa * 3600 / (3 * 10**f.log_viscosity)
    assert f.gain_m == pytest.approx(0.004 * (math.sqrt(1 + k) - 1), rel=1e-12)
    assert f.lost_m == pytest.approx(1 - math.log1p(k) / k, rel=1e-4)
    for cut in glass.CUTS_MM:
        f = at(680, "hour", 1.0, cut)
        assert f.lost_m is not None and f.gain_m is not None
        assert len(f.outline) == 21
        (top, _), (bottom, thick) = f.outline[0], f.outline[-1]
        assert top == pytest.approx(1 - f.lost_m, abs=1e-12)
        assert bottom == pytest.approx(0, abs=1e-12)
        assert thick == pytest.approx(glass.CUTS_MM[cut][1] + 1000 * f.gain_m, rel=1e-12)
        assert all(above[0] > below[0] for above, below in pairwise(f.outline))
        # Nothing stands on the head, so it stays as thick as it was cut.
        assert f.outline[0][1] == glass.CUTS_MM[cut][0]


def test_it_stops_once_the_foot_has_doubled():
    assert at(695, "hour").gain_m is not None
    f = at(705, "hour")
    assert (f.gain_m, f.lost_m, f.outline) == (None, None, [])
    assert f.noticed_s > 0
    # The temperature named lies on the slider for every time, height and cut.
    for span in glass.SPANS_S:
        for height in glass.HEIGHTS_M:
            for cut in glass.CUTS_MM:
                assert 20 < at(20, span, height, cut).noticed_c < 800


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"temperature_c": 19}, "temperature, °C, is 20 to 800"),
        ({"temperature_c": 801}, "temperature, °C, is 20 to 800"),
        ({"temperature_c": math.nan}, "temperature, °C, is 20 to 800"),
        ({"height_m": 0.1}, "height, m, is 0.2 to 3"),
        ({"height_m": 3.1}, "height, m, is 0.2 to 3"),
        ({"span": "week"}, "time is one of hour, year"),
        ({"cut": "round"}, "cut is one of even, foot, head"),
    ],
)
def test_refuses_what_no_control_sets(change: dict, says: str):
    with pytest.raises(ValueError, match=says):
        glass.Pane(**change)


def test_the_checks_hold_and_their_figures_are_those_of_their_words():
    found = {r.key: r for r in results("windowglass")}
    assert set(found) == {"liquid_700", "liquid_600", "transition", "foot_800", "hot_600", "seen_800"}
    assert all(r.deviation <= r.tolerance for r in found.values())
    assert f"{found['liquid_700'].measured:.2f} {found['liquid_600'].measured:.2f}" == "9.82 5.12"
    assert f"{found['transition'].measured:.2f}" == "12.36"
    assert f"{found['foot_800'].expected:.3f} {found['foot_800'].measured:.3f}" == "0.410 0.410"
    assert f"{found['hot_600'].expected:.1f} {found['hot_600'].measured:.1f}" == "36.8 36.8"
    assert f"{found['seen_800'].expected:.1f} {found['seen_800'].measured:.1f}" == "306.4 306.4"
    # The steps written out.
    assert f"{2485 * 9.81:.0f} {800 * 365.25 * 86400:.3g}" == "24378 2.52e+10"
    assert f"{3 * (1.1**2 - 1):.2f} {10 ** log_of(600):.3g}" == "0.63 5.12e+09"
    share = (at().noticed_c and log_of(at().noticed_c) - log_of(537.5)) / (24 - log_of(537.5))
    assert f"{share:.3f}" == "0.226"
