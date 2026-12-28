"""A football that is a wave (the page ``buckywave``): the figures its texts state, the film's chances against a sum of their own, the
status line's cases, the refusals and the check cases."""

import json
import math
from collections.abc import Callable
from pathlib import Path

import pytest

from staunlabor.domain.checks import buckywave as checks
from staunlabor.domain.checks import results
from staunlabor.domain.experiments import molecule_interference as e
from staunlabor.domain.experiments.molecule_interference import Setup, chances, figures, land, wavelength_pm

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales/exhibits/buckywave"
CODES = ("de-CH", "en", "es", "fr", "it", "hu", "zh")
#: A stripe is said to stand out from this contrast on (``SEEN`` in ``buckywave-page.tsx``).
SEEN = 0.1


def words(code: str) -> dict:
    return json.loads((LOCALES / f"{code}.json").read_text(encoding="utf8"))["experiments"]


def test_the_wave_of_the_page_s_start_is_far_smaller_than_the_ball() -> None:
    shown = figures(Setup())
    assert round(shown.wavelength_pm, 1) == 4.6
    assert round(shown.stripe_um) == 55
    # The ball is 1.01 nm across (Wikipedia, "Buckminsterfullerene", van der Waals diameter).
    assert 200 < 1010 / shown.wavelength_pm < 220


def test_the_beam_s_own_width_is_that_of_two_shadows_and_the_reading() -> None:
    assert round(e.beam_um(), 1) == 10.5
    # Through two slits by straight ways, evenly spread: the film sees x₂ + (x₂ − x₁)·L/D.
    steps = 200
    far = e.FILM_M / e.BEFORE_M
    even = [(k + 0.5) / steps - 0.5 for k in range(steps)]
    spots = [e.SECOND_UM * b * (1 + far) - e.FIRST_UM * a * far for a in even for b in even]
    read = 6 / (2 * math.sqrt(2 * math.log(2)))
    sigma = math.sqrt(sum(x * x for x in spots) / len(spots) + read**2)
    assert e.beam_sigma_um() == pytest.approx(sigma, rel=1e-4)


def test_the_slits_width_gives_the_first_stripe_two_thirds_and_the_third_next_to_nothing() -> None:
    assert e.share(0) == 1
    assert round(100 * e.share(1)) == 66
    assert round(100 * e.share(3), 1) == 0.2
    # Two slits act 15 nm narrower than the 50 nm they are cut to.
    assert e.SLIT_NM == 50 - 15


def test_the_film_s_chances_are_a_bell_curve_round_every_stripe_when_all_fly_alike() -> None:
    setup = Setup("c60", 80.0, 0.0)
    apart, sigma = figures(setup).stripe_um, e.beam_sigma_um()

    def by_hand(x: float) -> float:
        return sum(
            (1 if n == 0 else (math.sin(0.35 * math.pi * n) / (0.35 * math.pi * n)) ** 2)
            * math.exp(-(((x - n * apart) / sigma) ** 2) / 2)
            for n in range(-4, 5)
        )

    found = chances(setup)
    assert sum(found) == pytest.approx(1)
    wanted = [by_hand(j - 199.5) for j in range(400)]
    for got, want in zip(found, wanted, strict=True):
        assert got == pytest.approx(want / sum(wanted), abs=1e-9)


def test_unequal_speeds_blur_the_second_stripe_before_the_first() -> None:
    chosen, oven = figures(Setup("c60", 120.0, 0.17)), figures(Setup("c60", 120.0, 0.6))
    assert chosen.first > 0.99
    assert chosen.second > 0.99
    assert oven.first > 0.99
    assert oven.second < 0.01
    # About six stripes keep step at 17 %.
    assert round(chosen.coherence_pm / chosen.wavelength_pm) == 6
    assert round(chosen.coherence_pm) == 27
    assert figures(Setup(spread=0.0)).coherence_pm == 0


def test_heavier_things_close_their_stripes_in_until_the_beam_hides_them() -> None:
    at = {thing: figures(Setup(thing)) for thing in e.MASS_DA}
    assert at["dye"].second > SEEN
    for thing in ("giant", "clump"):
        assert at[thing].stripe_um < at[thing].beam_um
        for speed in (80.0, 250.0):
            for spread in (0.0, 0.6):
                assert figures(Setup(thing, speed, spread)).first < SEEN
    # From which mass on the stripes lie closer than the beam is wide, at 120 m/s.
    limit = 720 * at["c60"].stripe_um / at["c60"].beam_um
    assert round(limit, -2) == 3800


@pytest.mark.parametrize(
    ("setup", "line"),
    [
        (Setup(), "more"),
        (Setup("c60", 120.0, 0.6), "one"),
        (Setup("dye", 200.0, 0.35), "one"),
        (Setup("dye", 250.0, 0.6), "smeared"),
        (Setup("giant"), "blot"),
        (Setup("clump", 80.0, 0.0), "blot"),
    ],
)
def test_every_status_line_has_a_setting_that_gives_it(setup: Setup, line: str) -> None:
    shown = figures(setup)
    blot = "smeared" if shown.stripe_um > shown.beam_um else "blot"
    assert (blot if shown.first < SEEN else "one" if shown.second < SEEN else "more") == line
    if line == "smeared":
        # The unequal speeds do it: with all alike the first stripe stands out.
        assert figures(Setup(setup.thing, setup.speed_m_s, 0.0)).first > SEEN


def test_both_stripes_the_contrast_speaks_of_are_always_on_the_film() -> None:
    assert 2 * figures(Setup("c60", e.SLOWEST, 0.0)).stripe_um < e.HALF_UM


def test_a_real_football_has_a_wave_no_grating_could_show() -> None:
    # 430 g, within the 410 to 450 of the rules (Wikipedia, "Ball (association football)"), at 30 m/s.
    metres = wavelength_pm(0.430 / e.DALTON_KG, 30.0) * 1e-12
    assert f"{metres:.0e}" == "5e-35"


def test_a_molecule_falls_just_under_two_millimetres_on_its_way() -> None:
    fall_mm = 9.81 / 2 * ((e.BEFORE_M + e.FILM_M) / 120) ** 2 * 1000
    assert 1.8 < fall_mm < 2


def test_the_dots_fall_as_the_chances_say_and_none_depends_on_another() -> None:
    found = chances(Setup())
    dots = land(found, 1999, 0, 5000)
    assert land(found, 1999, 700, 50) == dots[700:750]
    near = sum(1 for x, _ in dots if abs(x) < 20) / 5000
    wanted = sum(p for j, p in enumerate(found) if abs(e.cell_um(j)) < 20)
    assert near == pytest.approx(wanted, abs=0.02)
    # "Hardly any land in between": the 20 µm between the middle and the first stripe, against as wide a strip on the first.
    gap = sum(1 for x, _ in dots if 18 < abs(x) < 38)
    stripe = sum(1 for x, _ in dots if 45 < abs(x) < 65)
    assert gap < 0.1 * stripe


@pytest.mark.parametrize(
    ("call", "says"),
    [
        (lambda: Setup("ball"), "no such thing"),
        (lambda: Setup(speed_m_s=79.0), "80 to 250"),
        (lambda: Setup(speed_m_s=math.nan), "80 to 250"),
        (lambda: Setup(spread=0.61), "0 to 0.6"),
        (lambda: Setup(spread=-0.1), "0 to 0.6"),
        (lambda: land([1.0] * e.CELLS, -1, 0, 1), "32 bits"),
    ],
)
def test_a_bad_input_is_refused(call: Callable[[], object], says: str) -> None:
    with pytest.raises(ValueError, match=says):
        call()


def test_the_checks_hold_and_every_one_has_its_words() -> None:
    held = {r.key: r for r in results("buckywave")}
    assert list(held) == ["slow", "fast", "first", "side", "reach"] == [case.key for case in checks.CASES]
    for result in held.values():
        assert result.deviation <= result.tolerance, result.key
    # 100 m/s give 5.5 pm where the source of the first stripe has 5.
    assert round(wavelength_pm(720, 100.0), 1) == 5.5
    assert round(held["side"].expected, 3) == 0.657
    for code in CODES:
        said = words(code)["checks"]["cases"]["buckywave"]
        assert set(said) == set(held)
        for key, result in held.items():
            assert ("step" in said[key]) == result.derived


@pytest.mark.parametrize("code", CODES)
def test_the_texts_state_the_figures_asserted_here(code: str) -> None:
    said = words(code)["buckywave"]
    point = "." if code in ("de-CH", "en", "zh") else ","

    def has(text: str, *numbers: str) -> None:
        plain = text.replace("\u00a0", " ")
        for number in numbers:
            assert number.replace(".", point) in plain, (code, number)

    has(said["model"]["numbers"], "120 m/s", "4.6 pm", "1 nm", "200", "100 nm")
    has(said["model"]["width"], "66", "0.2")
    has(said["model"]["reach"], "17", "6")
    has(said["computed"]["sum"], str(e.SPEEDS + 1))
    has(said["computed"]["setup"], "7", "5 µm", "1.13 m", "1.2 m", "6 µm", "10.5 µm", "50 nm", "15 nm", "35 nm")
    # The film is the page's own: Vienna's detector of 2001 was a laser, its single dots are of 2012.
    has(said["computed"]["setup"], "2001")
    has(said["at"]["real"], "1999", "2001", "2012")
    has(said["computed"]["left_out"], "120 m/s", "2 mm")
    has(said["sweet"]["answer"], "120 m/s", "3800 u")
    has(said["sweet"]["football"], "430 g", "30 m/s", "5·10⁻³⁵ m")
    has(said["play"]["caption"], "0.4 mm")
    for thing, atoms in (("c60", "60"), ("c70", "70"), ("dye", "114"), ("giant", "2000"), ("clump", "7000")):
        has(said["about"][thing], atoms)
        digits = "".join(c for c in said["about"][thing] if c.isdigit())
        assert str(int(e.MASS_DA[thing])) in digits
