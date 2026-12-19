"""The racket that turns over: its engine against the physics its page states.

Every figure in the page's catalogue sentences is asserted here: the Wilson
T-2000's moments, ``a`` = 12.54 and ``b`` = 0.063; the iPhone 8 Plus's 1.04, 4.23
and 5.25·10⁻⁴ kg·m²; the book of 24 × 17 × 3 cm; the page's throw, two turns a
second 3° off, its wobble growing at 11.2 a second, tenfold in 0.21 s, turning
over first after 0.38 s and then every 0.77 s, 1.51 turns of the handle
between flips, the face 153° round when the handle has gone round once; the
ideal flips 166.8°, 163.8° and 154.2°; the racket thrown 0.0001° off, 5.2 turns
between flips, 0.83 more for every tenfold smaller wobble, the book 8.2; about
the handle 35° of wobble and no flip; energy kept to 10⁻¹⁰ in ten seconds. And
the model's own claims: the time loop's flips where the elliptic solution puts
them, the angular momentum fixed in space, the separatrix's ideal flip by the
steps, a box spun flat that does turn over, the polhode, the refusals and the
checks' figures held to their words.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import racket_figures
from staunlabor.domain.experiments import racket_flip as r

pytestmark = pytest.mark.unit

PAGE = r.Throw()


def _stepped(throw: r.Throw, t_s: float) -> r.State:
    return r.advance_to(throw, r.start(throw), t_s)


def test_the_racket_is_van_damme_s_wilson_t_2000():
    assert r.moments(PAGE) == (0.121e-2, 1.638e-2, 1.748e-2)
    a, b = r.shape_ab(r.moments(PAGE))
    # Their note 14: a = 12.5372, b = 0.0629.
    assert f"{a:.4f}" == "12.5372" and f"{b:.4f}" == "0.0629"
    assert f"{a:.2f}" == "12.54" and f"{b:.3f}" == "0.063"


def test_the_phone_is_wheatland_s_iphone_as_a_box_and_the_book_is_24_by_17_by_3_cm():
    phone = r.moments(r.Throw(shape="phone"))
    assert [f"{i * 1e4:.2f}" for i in phone] == ["1.04", "4.23", "5.25"]
    assert r.PHONE_KG == 0.202 and r.PHONE_M == (0.1584, 0.0781, 0.0075)
    assert r.BOOK_M == (0.24, 0.17, 0.03)
    book = r.moments(r.Throw(shape="book"))
    assert book == pytest.approx(((0.17**2 + 0.03**2) / 12, (0.24**2 + 0.03**2) / 12, (0.24**2 + 0.17**2) / 12))
    box = r.moments(r.Throw(shape="box", length_m=0.3, width_m=0.2, thickness_m=0.1))
    assert box == pytest.approx((0.05 / 12, 0.10 / 12, 0.13 / 12), rel=1e-12)
    for m in (phone, book, box):
        assert m[0] < m[1] < m[2]


def test_a_multiple_of_the_moments_changes_no_motion():
    m, w = r.moments(PAGE), r.start(PAGE).w
    bigger = tuple(7.3 * i for i in m)
    assert r.elliptic(bigger, w) == pytest.approx(r.elliptic(m, w), rel=1e-14)
    y = (*w, 1.0, 0.0, 0.0, 0.0, 0.0)
    assert r._step(bigger, 0, y, 0.001) == pytest.approx(r._step(m, 0, y, 0.001), rel=1e-13)


def test_the_page_s_throw_wobbles_at_11_per_second_and_turns_over_after_0_38_s_then_every_0_77_s():
    assert (PAGE.shape, PAGE.axis, PAGE.spin_hz, PAGE.wobble_deg) == ("racket", 2, 2.0, 3.0)
    f = racket_figures(PAGE)
    assert f.flips and f.swing_s is None
    assert f.growth_per_s is not None and f"{f.growth_per_s:.1f}" == "11.2"
    # Tenfold in ln 10/λ.
    assert f"{math.log(10) / f.growth_per_s:.2f}" == "0.21"
    assert f.period_s is not None and f"{f.period_s:.2f}" == "1.54"
    assert f.first_flip_s is not None and f"{f.first_flip_s:.2f}" == "0.38"
    assert f.between_s is not None and f"{f.between_s:.2f}" == "0.77"
    assert f.turns_between is not None and f"{f.turns_between:.2f}" == "1.51"
    assert f.catch_deg is not None and f"{f.catch_deg:.0f}" == "153"
    # The elliptic solution's modulus, close to 1: the throw starts near the separatrix.
    found = r.elliptic(r.moments(PAGE), r.start(PAGE).w)
    assert found is not None and f"{math.sqrt(1 - found[1] ** 2):.4f}" == "0.9985"
    assert f"{found[0]:.2f}" == "11.16" and f"{f.period_s * found[0] / 4:.3f}" == "4.295"


def test_the_time_loop_turns_over_where_jacobi_s_functions_say():
    for throw in (PAGE, r.Throw(shape="phone"), r.Throw(shape="book", wobble_deg=0.5), r.Throw(spin_hz=5.0)):
        f = racket_figures(throw)
        assert f.first_flip_s is not None and f.between_s is not None
        state, seen = r.start(throw), []
        for n in range(4):
            due = f.first_flip_s + n * f.between_s
            state = r.advance_to(throw, state, due + f.between_s / 2)
            assert state.flips == n + 1
            seen.append(state.last_flip_s)
        # A tenth of a microsecond: the steps' error at five turns a second.
        assert seen == pytest.approx([f.first_flip_s + n * f.between_s for n in range(4)], abs=1e-7)


def test_stepping_in_pieces_is_stepping_at_once():
    once = _stepped(PAGE, 1.0)
    state = r.start(PAGE)
    for t in (0.0167, 0.0333, 0.25, 0.2501, 0.6, 1.0):
        state = r.advance_to(PAGE, state, t)
    assert state == once and once.steps == 1000 and r.time_s(once) == 1.0


def test_energy_and_angular_momentum_are_kept_and_the_momentum_stands_still_in_space():
    m = r.moments(PAGE)
    first = r.start(PAGE)
    later = _stepped(PAGE, 10.0)
    assert later.flips == 13
    assert abs(r.energy_drift(PAGE, later)) < 1e-10
    before, after = r.invariants(m, first.w), r.invariants(m, later.w)
    assert after[1] == pytest.approx(before[1], rel=1e-10)
    fixed = r.rotate(first.q, tuple(m[i] * first.w[i] for i in range(3)))
    moved = r.rotate(later.q, tuple(m[i] * later.w[i] for i in range(3)))
    # To 10⁻⁹ of its size, 0.21 kg·m²/s.
    assert moved == pytest.approx(fixed, abs=1e-9)
    assert sum(c * c for c in later.q) == pytest.approx(1.0, rel=1e-15)


def test_about_the_length_and_through_the_face_it_never_turns_over():
    for shape in ("racket", "phone", "book"):
        for axis in (1, 3):
            throw = r.Throw(shape=shape, axis=axis)
            f = racket_figures(throw)
            assert not f.flips and f.first_flip_s is None and f.turns_between is None and f.catch_deg is None
            assert f.growth_per_s is None and f.swing_s is not None
            assert _stepped(throw, 10.0).flips == 0
    # About the racket's handle 3° of angular velocity put its angular momentum 35° off the handle.
    handle = racket_figures(r.Throw(axis=1))
    assert f"{handle.tilt_deg:.0f}" == "35"
    assert handle.swing_s is not None and f"{handle.swing_s:.2f}" == "0.54"
    assert f"{racket_figures(PAGE).tilt_deg:.2f}" == "0.22"


def test_a_long_thin_box_spun_flat_turns_over_beyond_the_separatrix():
    stick = r.Throw(shape="box", length_m=0.5, width_m=0.011, thickness_m=0.01, axis=3, wobble_deg=25.0)
    f = racket_figures(stick)
    assert f.flips and f.swing_s is not None and f.first_flip_s is not None
    assert _stepped(stick, f.first_flip_s + 0.01).flips == 1
    calmer = r.Throw(shape="box", length_m=0.5, width_m=0.011, thickness_m=0.01, axis=3, wobble_deg=15.0)
    assert not racket_figures(calmer).flips and _stepped(calmer, 3.0).flips == 0


def test_a_nearly_perfect_throw_spins_longer_by_the_log_of_its_wobble():
    finest = racket_figures(r.Throw(wobble_deg=1e-4))
    finer = racket_figures(r.Throw(wobble_deg=1e-3))
    assert finest.turns_between is not None and finer.turns_between is not None
    assert f"{finest.turns_between:.1f}" == "5.2"
    a, b = r.shape_ab(r.moments(PAGE))
    step = math.log(100) / math.sqrt(a * b) / (2 * math.pi)
    assert f"{step:.2f}" == "0.83"
    assert finest.turns_between - finer.turns_between == pytest.approx(step, rel=1e-4)
    book = racket_figures(r.Throw(shape="book", wobble_deg=1e-4))
    assert book.turns_between is not None and f"{book.turns_between:.1f}" == "8.2"
    # And it waits longer before the first flip: 1.31 s instead of 0.38 s.
    assert finest.first_flip_s is not None and f"{finest.first_flip_s:.2f}" == "1.31"


def test_the_ideal_flips_are_van_damme_s_and_the_steps_reach_them_on_the_separatrix():
    flips = [r.ideal_deg(r.moments(r.Throw(shape=s))) for s in ("racket", "phone", "book")]
    assert [f"{d:.1f}" for d in flips] == ["166.8", "163.8", "154.2"]
    # Their racket's ε₀: 0.1150 rad by their approximation, within their 10⁻³ of eq. 19.
    assert (180 - flips[0]) / 2 * math.pi / 180 == pytest.approx(0.1150, abs=1e-3)
    for shape in ("racket", "phone", "book"):
        m = r.moments(r.Throw(shape=shape))
        a, b = r.shape_ab(m)
        eps = math.radians(180 - r.ideal_deg(m)) / 2
        # On the separatrix (γ = 0), sin²θ = a/(a + b·sin²ψ), from ψ₀ = ε₀; their eq. 6 for M.
        theta = math.asin(math.sqrt(a / (a + b * math.sin(eps) ** 2)))
        big = (math.cos(theta), -math.sin(theta) * math.cos(eps), math.sin(theta) * math.sin(eps))
        y: tuple[float, ...] = (*(big[i] / m[i] for i in range(3)), 1.0, 0.0, 0.0, 0.0, 0.0)
        psi = eps
        while True:
            nxt = r._step(m, 0, y, 0.0005 * m[1])
            turn = r._face_turn(m, y, nxt)
            if nxt[7] >= 2 * math.pi:
                psi += (2 * math.pi - y[7]) / (nxt[7] - y[7]) * turn
                break
            y, psi = nxt, psi + turn
        # The last step's share placed linearly: 10⁻⁹ at a 2000th of a radian a step.
        assert psi == pytest.approx(math.pi - eps, abs=1e-8)


def test_the_angular_momentum_runs_round_its_path_on_the_sphere():
    m = r.moments(PAGE)
    for towards in ((0.3, 1.0, 0.0), (0.0, 1.0, 0.3), (1.0, 0.0, 0.2), (-1.0, 0.2, 0.0), (0.1, 0.2, -1.0)):
        size = math.sqrt(sum(c * c for c in towards))
        energy = sum((c / size) ** 2 / i for c, i in zip(towards, m, strict=True))
        path = r.polhode(m, towards, 48)
        assert len(path) == 48
        for p in path:
            assert sum(c * c for c in p) == pytest.approx(1.0, rel=1e-12)
            assert sum(c * c / i for c, i in zip(p, m, strict=True)) == pytest.approx(energy, rel=1e-9)
    # The page's throw: its own path, round axis 1, through where it started.
    w = r.start(PAGE).w
    big = tuple(m[i] * w[i] for i in range(3))
    path = r.polhode(m, big, 360)
    size = math.sqrt(sum(c * c for c in big))
    near = min(sum((p[i] - big[i] / size) ** 2 for i in range(3)) for p in path)
    assert near < 1e-4 and all(p[0] > 0 for p in path)


def test_the_steps_are_a_millisecond_and_the_figures_runs_stay_bounded():
    assert r.STEP_S == 0.001 and r.MOST_STEPS == 20_000
    slow = r.Throw(shape="box", length_m=0.5, width_m=0.49, thickness_m=0.01, spin_hz=0.1, wobble_deg=1e-4)
    f = racket_figures(slow)
    assert f.period_s is not None and f.period_s > 600
    assert f.turns_between is not None and f.catch_deg is not None


def test_the_engine_refuses_what_no_throw_can_be():
    with pytest.raises(ValueError, match="racket, a phone"):
        r.Throw(shape="ball")  # type: ignore[arg-type]
    with pytest.raises(ValueError, match="longer than wide"):
        r.Throw(width_m=0.2)
    with pytest.raises(ValueError, match="lengths"):
        r.Throw(thickness_m=math.nan)
    with pytest.raises(ValueError, match="axis 1, 2 or 3"):
        r.Throw(axis=4)
    with pytest.raises(ValueError, match="axis 1, 2 or 3"):
        r.Throw(axis=True)
    with pytest.raises(ValueError, match=r"0\.1 to 10 turns"):
        r.Throw(spin_hz=11.0)
    with pytest.raises(ValueError, match=r"0\.0001° to 30°"):
        r.Throw(wobble_deg=0.0)
    with pytest.raises(ValueError, match="forwards"):
        r.advance_to(PAGE, _stepped(PAGE, 0.5), 0.4)
    with pytest.raises(ValueError, match="at most 600 s"):
        r.advance_to(PAGE, r.start(PAGE), 601.0)
    with pytest.raises(ValueError, match="a moment"):
        r.advance_to(PAGE, r.start(PAGE), math.inf)
    with pytest.raises(ValueError, match="three points"):
        r.polhode(r.moments(PAGE), (1.0, 0.0, 0.0), 2)
    with pytest.raises(ValueError, match="through a direction"):
        r.polhode(r.moments(PAGE), (0.0, 0.0, 0.0), 12)


def test_the_six_checks_hold():
    found = results("racket")
    assert [c.key for c in found] == ["moments", "growth", "swing", "period", "turns", "ideal"]
    for c in found:
        assert c.deviation <= c.tolerance, c.key
    assert [c.derived for c in found] == [False, False, True, False, False, False]


def test_the_checks_figures_are_the_ones_their_words_state():
    found = {c.key: c for c in results("racket")}
    assert f"{found['moments'].measured * 1e4:.3f}" == "4.233"
    assert f"{found['growth'].expected:.2f}" == "11.16"
    assert f"{found['swing'].expected:.3f}" == "0.506"
    assert f"{found['period'].expected:.3f}" == "1.539"
    assert f"{found['turns'].expected:.2f}" == "8.17"
    assert f"{found['ideal'].expected:.3f}" == "166.824" and f"{found['ideal'].measured:.3f}" == "166.828"
    assert f"{found['moments'].tolerance:.2%}" == "0.12%"
    assert f"{found['growth'].deviation:.0e}" == "3e-05" and f"{found['swing'].deviation:.0e}" == "2e-12"
    assert f"{found['period'].deviation:.1e}" == "1.5e-09" and f"{found['ideal'].deviation:.1e}" == "2.6e-05"
    # The book: c = 7.6·10⁻¹³, a·b = 0.31, and the letter's closed estimate 8.42 turns.
    m = r.moments(r.Throw(shape="book", wobble_deg=1e-4))
    w = r.start(r.Throw(shape="book", wobble_deg=1e-4)).w
    a, b = r.shape_ab(m)
    c = m[0] * (m[1] - m[0]) * w[0] ** 2 / r.invariants(m, w)[1]
    assert f"{c:.1e}" == "7.6e-13" and f"{a * b:.2f}" == "0.31"
    assert f"{(math.log(4 * b / c) + 2 * math.log(2)) / math.sqrt(a * b) / (2 * math.pi):.2f}" == "8.42"
    assert found["moments"].setting["shape"] == "phone" and found["turns"].setting["shape"] == "book"
    assert found["swing"].setting["axis"] == 3.0 and found["growth"].setting["wobble_deg"] == 1e-4
