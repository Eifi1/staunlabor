"""The echo out of the water: the engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: 63.9 million turns a second at
1.5 T; five more protons in a million, 330 million million in a cubic millimetre of water; the
nudge 255,000 times weaker than the magnet's field; the fan open all round after 16 ms; the echo
of 37 % beside 2 % without a second pulse; Hahn's half at 90° and his best pair of pulses at
120°; 426 Hz a millimetre; the bright and the dark tissues of an early and a late picture. The
closed signal is held against Bloch's equations, integrated for a crowd of arrows.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import magnetic_resonance as m
from staunlabor.domain.experiments import mri_figures

pytestmark = pytest.mark.unit

PAGE = m.Scan()
EARLY = m.Scan(tau_ms=8.0, tr_ms=500.0)
#: Water: a milligram to the cubic millimetre, two protons of hydrogen in 18.015 g/mol.
PROTONS_A_MM3 = 1e-3 / 18.015 * 2 * 6.02214076e23


def test_the_page_starts_with_an_even_wait_and_a_half_turn():
    assert (PAGE.tissue, PAGE.uneven_ppm, PAGE.tau_ms, PAGE.flip_deg, PAGE.tr_ms) == ("grey", 1.0, 50.0, 180.0, 4000.0)
    assert (m.FIELD_T, round(m.BODY_K - 273.15)) == (1.5, 37)


def test_a_proton_turns_64_million_times_a_second():
    assert f"{m.larmor_mhz(1.5):.1f}" == "63.9"
    # The very radio pitch of a 3 T scanner is twice that.
    assert f"{m.larmor_mhz(3.0):.1f}" == "127.7"


def test_five_in_a_million_more_stand_along_the_field():
    assert f"{1e6 * m.excess(1.5):.1f}" == "4.9" and f"{1e6 * m.excess(3.0):.1f}" == "9.9"
    # A cubic millimetre of water still leaves 330 million million of them.
    assert f"{PROTONS_A_MM3 * m.excess(1.5):.1e}" == "3.3e+14"


def test_a_weak_nudge_in_time_tips_the_crowd():
    # A field turning along turns the arrows by γ/(2π)·B₁·t: a quarter turn in the pulse's time.
    nudge_ut = 0.25 / (m.GAMMA_MHZ_T * m.PULSE_MS * 1e-3)
    assert f"{nudge_ut:.1f}" == "5.9"
    assert round(m.FIELD_T / (nudge_ut * 1e-6), -3) == 255_000
    # In the millisecond the pulse lasts the arrows turn some 64,000 times.
    assert round(m.larmor_mhz(m.FIELD_T) * 1e6 * m.PULSE_MS * 1e-3, -3) == 64_000


def test_a_millionth_of_unevenness_fans_the_arrows_out_in_16_ms():
    assert f"{m.width_hz(PAGE):.0f}" == "64"
    f = mri_figures(PAGE)
    assert f.fanned_ms is not None and f"{f.fanned_ms:.1f}" == "15.7"
    assert m.signal(PAGE, f.fanned_ms) == pytest.approx(0, abs=1e-12)
    first, last = m.arrow(PAGE, -1, f.fanned_ms), m.arrow(PAGE, 1, f.fanned_ms)
    assert first == pytest.approx(last, abs=1e-12) and first[0] < 0
    assert mri_figures(replace(PAGE, uneven_ppm=0.0)).fanned_ms is None


def test_the_echo_brings_back_what_the_unevenness_took_and_nothing_else():
    f = mri_figures(PAGE)
    assert f.echo_ms == 100 and f"{100 * f.echo:.0f}" == "37" and f"{100 * f.alone:.0f}" == "2"
    assert m.signal(PAGE, 100.0) == pytest.approx(math.exp(-1), rel=1e-12)
    for uneven in (0.0, 0.3, 1.0, 2.0, 3.0):
        assert m.signal(replace(PAGE, uneven_ppm=uneven), 100.0) == pytest.approx(math.exp(-1), rel=1e-12)
    # At the echo every arrow points where the first pulse had laid it.
    for place in (-1.0, -0.4, 0.0, 0.7, 1.0):
        assert m.arrow(PAGE, place, 100.0) == pytest.approx((math.exp(-1), 0.0), abs=1e-12)
    # Without a second pulse there is none.
    still = replace(PAGE, flip_deg=0.0)
    assert m.echo(still) == 0 and m.signal(still, 100.0) == pytest.approx(f.alone, rel=1e-12)


def test_who_ran_ahead_is_behind_after_the_second_pulse():
    # The fastest gains 1.6 turns in 50 ms, lacks them after the pulse and has them back at 100 ms.
    assert f"{m.ahead_turns(PAGE, 1.0, 49.999999):.1f}" == "1.6"
    assert f"{m.ahead_turns(PAGE, 1.0, 50.0):.1f}" == "-1.6"
    assert m.ahead_turns(PAGE, 1.0, 100.0) == 0
    for t in (20.0, 70.0):
        x, y = m.arrow(PAGE, 0.6, t)
        turned = 2 * math.pi * m.ahead_turns(PAGE, 0.6, t)
        assert math.atan2(y, x) == pytest.approx(math.remainder(turned, 2 * math.pi), abs=1e-9)


def test_a_quarter_turn_brings_back_half_as_hahn_found():
    quarter = replace(PAGE, flip_deg=90.0)
    assert m.echo(quarter) == pytest.approx(0.5 * m.echo(PAGE), rel=1e-12)
    # Two like pulses: "The echo gives maximum available amplitude at ω₁t_w=2π/3" (Hahn, Fig. 1).
    pair = {deg: math.sin(math.radians(deg)) * math.sin(math.radians(deg) / 2) ** 2 for deg in range(181)}
    assert max(pair, key=pair.__getitem__) == 120
    assert pair[90] == pytest.approx(0.5)


def test_below_a_half_turn_the_signal_at_the_echo_is_more_than_the_echo():
    # In a nearly even field the arrows not turned over are still together, and are heard with it.
    said = {(0.1, 90.0): ("27", "18", "17"), (0.1, 45.0): ("20", "5", "17"), (1.0, 90.0): ("19", "18", "2")}
    for (uneven, flip), words in said.items():
        s = replace(PAGE, uneven_ppm=uneven, flip_deg=flip)
        f = mri_figures(s)
        assert tuple(f"{100 * v:.0f}" for v in (m.signal(s, f.echo_ms), f.echo, f.alone)) == words


def _bloch(s: m.Scan, hz: float, until_ms: float) -> complex:
    """One arrow by Bloch's equations in the turning frame, stepped by Runge-Kutta every 0.05 ms,
    the second pulse a rotation about x between two steps."""
    t1, t2 = m.T1_MS[s.tissue], m.T2_MS[s.tissue]
    w = 2 * math.pi * hz / 1000

    def rate(v: tuple[float, float, float]) -> tuple[float, float, float]:
        x, y, z = v
        return -w * y - x / t2, w * x - y / t2, (1 - z) / t1

    v, h = (1.0, 0.0, 0.0), 0.05
    for k in range(round(until_ms / h)):
        if k == round(s.tau_ms / h):
            c, sn = math.cos(math.radians(s.flip_deg)), math.sin(math.radians(s.flip_deg))
            v = (v[0], c * v[1] - sn * v[2], sn * v[1] + c * v[2])
        a = rate(v)
        b = rate(tuple(p + h / 2 * q for p, q in zip(v, a, strict=True)))
        c3 = rate(tuple(p + h / 2 * q for p, q in zip(v, b, strict=True)))
        d = rate(tuple(p + h * q for p, q in zip(v, c3, strict=True)))
        v = tuple(p + h / 6 * (q + 2 * r + 2 * u + e) for p, q, r, u, e in zip(v, a, b, c3, d, strict=True))
    return complex(v[0], v[1])


@pytest.mark.parametrize(
    "scan",
    [
        m.Scan(tau_ms=20.0),
        m.Scan(tissue="fluid", tau_ms=15.0, flip_deg=90.0),
        m.Scan(tissue="white", tau_ms=10.0, flip_deg=130.0, uneven_ppm=2.0),
    ],
)
def test_the_closed_arrows_solve_blochs_equations(scan: m.Scan):
    half = m.width_hz(scan) / 2
    for t in (scan.tau_ms / 2, 1.4 * scan.tau_ms, 2 * scan.tau_ms):
        for place in (-1.0, -0.35, 0.6):
            assert complex(*m.arrow(scan, place, t)) == pytest.approx(_bloch(scan, place * half, t), abs=1e-6)


def test_the_signal_is_the_mean_of_the_crowd():
    for scan in (PAGE, m.Scan(tissue="fluid", flip_deg=90.0), m.Scan(tissue="white", flip_deg=130.0, uneven_ppm=2.5)):
        for t in (0.0, 4.0, 20.0, 49.0, 50.0, 63.0, 95.0, 100.0, 160.0):
            crowd = [complex(*m.arrow(scan, (i + 0.5) / 1000 - 1, t)) for i in range(2000)]
            assert m.signal(scan, t) == pytest.approx(abs(sum(crowd) / 2000), abs=1e-4)


def test_an_early_picture_shows_white_matter_brightest_a_late_one_the_fluid():
    early, late = mri_figures(EARLY), mri_figures(PAGE)
    assert [f"{100 * v:.0f}" for v in (early.white, early.grey, early.fluid)] == ["40", "36", "11"]
    assert [f"{100 * v:.0f}" for v in (late.white, late.grey, late.fluid)] == ["33", "36", "57"]
    assert (early.echo_ms, late.echo_ms) == (16, 100)


def test_the_gradient_makes_place_a_pitch():
    # MHz a tesla times mT a metre: Hz a millimetre.
    pitch_hz_mm = m.GAMMA_MHZ_T * m.GRADIENT_MT_M
    assert f"{pitch_hz_mm:.0f}" == "426"
    # From one end of the row to the other: 85 kHz.
    assert f"{pitch_hz_mm * m.SPAN_MM / 1000:.0f}" == "85"
    assert (m.SAMPLES, m.SPAN_MM, m.GRADIENT_MT_M) == (101, 200.0, 10.0)
    # Two readings lie 1/85 kHz apart, so that all 101 take 1.2 ms.
    assert f"{m.SAMPLES / (pitch_hz_mm * m.SPAN_MM) * 1000:.1f}" == "1.2"


def test_the_picture_gives_the_row_back():
    for scan in (PAGE, EARLY, replace(PAGE, flip_deg=90.0)):
        row = m.picture(scan)
        assert len(row) == m.PLACES
        assert row == pytest.approx(row[::-1], abs=1e-12)
        # In the middle of the wide pieces, away from the edges, to a hundredth of the full signal.
        assert row[100] == pytest.approx(m.brightness(scan, "fluid"), abs=0.015)
        assert row[62] == pytest.approx(m.brightness(scan, "white"), abs=0.01)
        assert row[2] == pytest.approx(0, abs=0.015)
        # Every reading's sum is the row's own: the echo at its height is all of it.
        whole = sum((b - a) * m.brightness(scan, tissue) for a, b, tissue in m.ROW)
        assert math.fsum(row[:-1]) == pytest.approx(whole, rel=1e-9)
    assert max(map(abs, m.picture(replace(PAGE, flip_deg=0.0)))) == 0


def test_the_readings_are_the_echo_with_the_gradient_on():
    # One reading, summed from the arrows along the row, is the coefficient the picture uses.
    n, step = 7, 0.1
    k = 2 * math.pi * n / m.SPAN_MM
    heard = sum(
        m.brightness(PAGE, tissue) * step * cmath.exp(1j * k * (a + (i + 0.5) * step))
        for a, b, tissue in m.ROW
        for i in range(round((b - a) / step))
    )
    row = m.picture(PAGE)[:-1]
    back = sum(v * cmath.exp(1j * k * (i - 100)) for i, v in enumerate(row))
    assert back == pytest.approx(heard, rel=1e-4)


def test_the_checks_agree_and_their_words_figures_hold():
    checked = {r.key: r for r in results("mri")}
    assert list(checked) == ["pitch", "excess", "fan", "echo", "half", "contrast"]
    assert all(r.deviation <= r.tolerance for r in checked.values())
    said = {"pitch": "63.87", "excess": "4.94", "fan": "0.409", "echo": "0.368", "half": "0.478", "contrast": "0.396"}
    for key, words in said.items():
        digits = len(words.split(".")[1])
        assert f"{checked[key].measured:.{digits}f}" == words == f"{checked[key].expected:.{digits}f}"


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"tissue": "bone"}, "white matter, grey matter or the fluid"),
        ({"uneven_ppm": 3.1}, "0 to 3 millionths"),
        ({"tau_ms": 4.0}, "5 to 90 ms"),
        ({"flip_deg": -1.0}, "0 to 180 degrees"),
        ({"tr_ms": math.nan}, "200 to 6000 ms"),
    ],
)
def test_the_engine_refuses_what_it_cannot_scan(change: dict[str, float | str], message: str):
    with pytest.raises(ValueError, match=message):
        m.Scan(**{"tissue": "grey", **change})  # type: ignore[arg-type]


def test_the_engine_refuses_a_moment_an_arrow_and_a_field_out_of_bounds():
    with pytest.raises(ValueError, match="0 to 200 ms"):
        m.signal(PAGE, 201.0)
    with pytest.raises(ValueError, match="between -1"):
        m.arrow(PAGE, 1.5, 1.0)
    with pytest.raises(ValueError, match="at most 25 T"):
        m.larmor_mhz(0.0)
