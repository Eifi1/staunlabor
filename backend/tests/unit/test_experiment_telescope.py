"""The telescope of two lenses against the optics its page states.

Every figure in the page's catalogue sentences is asserted here: 40-fold from
1 m and 25 mm, the 9.0 mm picture, tubes of 102.5 and 97.5 cm, the moon 20.7°
wide, fields of 1.25° and 14′, a bundle of 1.5 mm, 225 times the light on 1600
times the area, so 14 %; 2.3″ and 4.3 km for 60 mm, 112 km for the naked eye, even
at 26-fold, 4.6′ at the 120-fold of the rule; 30 and 100 mm; the rays through both
lenses; Airy's 1.22 from the wave itself; the refusals; the checks.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import kepler_telescope as engine
from staunlabor.domain.experiments import telescope_figures

pytestmark = pytest.mark.unit

#: "Diameter c. 85 km" (Wikipedia, "Tycho (lunar crater)"): the large crater of the made-up piece of moon.
TYCHO_KM = 85.0
#: The piece's small craters and its width: the page's own; `telescope-page.test.tsx` holds the drawing to them.
SMALL_KM = (20.0, 10.0, 5.0)
PIECE_KM = 120.0
#: The pupil by day and that "of a youthful dark-adapted human eye", 7.14 mm (Wikipedia, "Exit pupil"), rounded.
DAY_PUPIL_MM, DARK_PUPIL_MM = 4.0, 7.0

PAGE = engine.Telescope()
GALILEI = engine.Telescope(kind="galilei")


def test_the_page_s_telescope_magnifies_40_times_and_turns_the_moon_upside_down():
    f = telescope_figures(PAGE)
    assert f.magnification == -40.0 and f.length_mm == 1025.0
    assert f"{f.picture_mm:.1f}" == "9.0"
    assert f"{engine.moon_deg():.2f}" == "0.52" and f"{f.moon_seen_deg:.1f}" == "20.7"
    assert f.field_deg == 1.25 and f.field_seen_deg == 50.0
    # The moon fits in it twice.
    assert 2 < f.field_deg / engine.moon_deg() < 2.5


def test_galilei_s_stands_upright_in_a_shorter_tube_and_shows_under_half_the_moon():
    f = telescope_figures(GALILEI)
    assert f.magnification == 40.0 and f.length_mm == 975.0
    assert f"{f.field_deg * 60:.0f}" == "14" and f"{f.field_seen_deg:.1f}" == "9.4"
    assert 0.4 < f.field_deg / engine.moon_deg() < 0.5
    # As long as the bundle is narrower than the pupil, the eyepiece does not matter.
    other = telescope_figures(engine.Telescope(kind="galilei", objective_mm=990.0, eyepiece_mm=15.0))
    assert other.length_mm == 975.0 and other.field_deg == pytest.approx(f.field_deg, rel=1e-12)
    # A bundle wider than the pupil: the objective's width counts.
    wide = engine.Telescope(kind="galilei", objective_mm=200.0, eyepiece_mm=50.0, aperture_mm=100.0)
    assert telescope_figures(wide).field_seen_deg == pytest.approx(math.degrees(100 / 150), rel=1e-12)


@pytest.mark.parametrize("telescope", [PAGE, GALILEI, engine.Telescope(objective_mm=300.0, eyepiece_mm=40.0)])
def test_parallel_rays_leave_parallel_at_the_magnified_angle_in_a_bundle_as_wide_as_the_exit_pupil(telescope):
    angle = 0.004
    rays = [engine.trace(telescope, h, angle) for h in (-30.0, 0.0, 30.0)]
    f = telescope_figures(telescope)
    for ray in rays:
        assert ray.leaving == pytest.approx(f.magnification * angle, rel=1e-9)
    assert abs(rays[2].second_mm - rays[0].second_mm) == pytest.approx(f.exit_pupil_mm, rel=1e-9)
    # At the focus all of them are in one point, a millimetre's part from the axis: the picture.
    heights = [r.first_mm + r.slope * telescope.objective_mm for r in rays]
    assert heights == pytest.approx([telescope.objective_mm * angle] * 3, rel=1e-9)


@pytest.mark.parametrize("p_mm", [2.5, 4.0, 8.0])
def test_half_the_light_is_lost_at_the_rim_of_galilei_s_field(p_mm):
    """At the rim the leaving bundle's middle, or the pupil's, lies on the edge of the wider of the two."""
    t = engine.Telescope(kind="galilei", pupil_mm=p_mm)
    f = telescope_figures(t)
    rim = math.radians(f.field_deg / 2)
    assert abs(engine.trace(t, 0.0, rim).second_mm) == pytest.approx(max(p_mm, f.exit_pupil_mm) / 2, rel=1e-9)


def test_225_times_the_light_on_1600_times_the_area_looks_14_percent_as_bright():
    f = telescope_figures(PAGE)
    assert f.exit_pupil_mm == 1.5 and f.light == 225.0
    assert f"{100 * f.brightness:.0f}" == "14"
    assert f.brightness == pytest.approx(f.light / 40**2, rel=1e-12)


def test_a_surface_never_looks_brighter_than_without_the_telescope():
    for f1 in (200.0, 600.0, 1200.0):
        for f2 in (5.0, 20.0, 50.0):
            for d in (10.0, 60.0, 100.0):
                f = telescope_figures(engine.Telescope(objective_mm=f1, eyepiece_mm=f2, aperture_mm=d))
                assert f.brightness <= 1 + 1e-12
                assert (f.state == "wasted") == (f.exit_pupil_mm > 4.0)
    weak = telescope_figures(engine.Telescope(objective_mm=200.0, eyepiece_mm=50.0, aperture_mm=100.0))
    assert weak.state == "wasted" and weak.light == pytest.approx(16.0) and weak.brightness == pytest.approx(1.0)


def test_60_mm_draw_4_3_km_on_the_moon_however_strong_the_eyepiece():
    f = telescope_figures(PAGE)
    assert f"{f.lens_arcsec:.1f}" == "2.3" and f"{f.finest_km:.1f}" == "4.3"
    assert f.state == "lens" and f"{f.fit_power:.0f}" == "26" and f.most_power == 120.0
    assert telescope_figures(engine.Telescope(eyepiece_mm=5.0)).finest_km == f.finest_km
    assert telescope_figures(engine.Telescope(eyepiece_mm=5.0)).state == "empty"
    weak = telescope_figures(engine.Telescope(eyepiece_mm=50.0))
    assert weak.state == "eye" and f"{weak.finest_km:.1f}" == "5.6"
    # The even magnification is one of the lens's, not a last bit short of it.
    even = telescope_figures(engine.Telescope(eyepiece_mm=1000 / f.fit_power))
    assert even.state == "lens" and even.finest_km == pytest.approx(f.finest_km, rel=1e-12)
    # The rule's 120-fold: the finest detail 4.6 minutes of arc before the eye, a bundle of half a millimetre.
    rule = telescope_figures(engine.Telescope(eyepiece_mm=1000 / 120))
    assert rule.state == "lens" and rule.exit_pupil_mm == pytest.approx(0.5)
    assert f"{120 * f.lens_arcsec / 60:.1f}" == "4.6"


def test_the_naked_eye_tells_112_km_apart_and_a_wider_lens_draws_finer():
    assert f"{engine.finest_km(60.0, 1.0):.0f}" == "112"
    for width, power, km in ((30.0, "13", "8.6"), (60.0, "26", "4.3"), (100.0, "43", "2.6")):
        f = telescope_figures(engine.Telescope(aperture_mm=width, eyepiece_mm=5.0))
        assert f"{f.fit_power:.0f}" == power and f"{f.finest_km:.1f}" == km
        # Lens and eye are even where the leaving bundle is 2.3 mm wide.
        assert f"{width / f.fit_power:.1f}" == "2.3"
    assert engine.finest_km(30.0, 200.0) == pytest.approx(2 * engine.finest_km(60.0, 200.0), rel=1e-12)
    # No pupil of the page's blurs more than the eye's minute itself.
    assert engine.lens_arcsec(engine.PUPILS_MM[0]) < 60


def test_the_piece_of_moon_and_the_pupils_marked():
    # Tycho fits in the piece, and the page's 4.3 km leave every crater of it to be seen, the smallest just so.
    assert TYCHO_KM < PIECE_KM and max(SMALL_KM) < TYCHO_KM
    assert (
        telescope_figures(PAGE).finest_km < min(SMALL_KM) < telescope_figures(replace(PAGE, eyepiece_mm=50)).finest_km
    )
    # The naked eye would tell not even Tycho's rims apart at the page's one minute of arc.
    assert engine.finest_km(60.0, 1.0) > TYCHO_KM
    assert PAGE.pupil_mm == DAY_PUPIL_MM and f"{7.14:.0f}" == f"{DARK_PUPIL_MM:.0f}"
    assert engine.PUPILS_MM[0] < DAY_PUPIL_MM < DARK_PUPIL_MM < engine.PUPILS_MM[1]


def test_more_width_brings_more_only_with_enough_magnification():
    def at(width: float, f2: float):
        return telescope_figures(engine.Telescope(objective_mm=600.0, eyepiece_mm=f2, aperture_mm=width))

    # 12 times: neither light nor detail. 60 times: both. The moon stays as large.
    weak, strong = (at(60.0, 50.0), at(100.0, 50.0)), (at(60.0, 10.0), at(100.0, 10.0))
    assert weak[0].light == weak[1].light and weak[0].finest_km == weak[1].finest_km
    assert strong[0].light < strong[1].light and strong[0].finest_km > strong[1].finest_km
    assert strong[0].moon_seen_deg == strong[1].moon_seen_deg


def test_the_1_22_is_the_first_dark_ring_of_a_round_opening():
    """The first naught of ``J₁(x)``, from its integral, over π."""

    def j1(x: float) -> float:
        n = 2000
        return sum(math.cos(a - x * math.sin(a)) for a in ((k + 0.5) * math.pi / n for k in range(n))) / n

    lo, hi = 3.0, 4.5
    for _ in range(50):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if j1(mid) > 0 else (lo, mid)
    assert f"{lo / math.pi:.2f}" == f"{engine.AIRY}"


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"kind": "newton"}, "Kepler's or Galilei's"),
        ({"objective_mm": 199.0}, "200 to 1200"),
        ({"objective_mm": math.nan}, "200 to 1200"),
        ({"eyepiece_mm": 51.0}, "5 to 50"),
        ({"aperture_mm": 9.0}, "10 to 100"),
        ({"pupil_mm": 2.0}, "2.5 to 8"),
    ],
)
def test_refuses_what_the_page_cannot_build(change, says):
    with pytest.raises(ValueError, match=says):
        engine.Telescope(**change)


def test_refuses_openings_magnifications_and_rays_that_are_none():
    with pytest.raises(ValueError, match="wider than naught"):
        engine.lens_arcsec(0.0)
    with pytest.raises(ValueError, match="more than naught"):
        engine.finest_km(60.0, 0.0)
    with pytest.raises(ValueError, match="height and an angle"):
        engine.trace(PAGE, math.inf, 0.0)


def test_the_checks_hold_and_say_what_their_words_say():
    by_key = {r.key: r for r in results("telescope")}
    assert set(by_key) == {"forty", "moon", "binoculars", "rayleigh", "empty", "keyhole"}
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['moon'].expected:.1f}" == "20.8" and f"{by_key['moon'].measured:.1f}" == "20.7"
    assert f"{by_key['rayleigh'].expected:.2f}" == "2.31"
    assert f"{by_key['keyhole'].measured:.1f}" == "14.0"
    assert [k for k, r in by_key.items() if r.derived] == ["keyhole"]
