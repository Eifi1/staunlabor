"""The racket that turns over, checked: the phone's middle moment against
Wheatland et al.'s table; the racket's wobble about its middle axis growing as
their ``e^{λt}`` in the page's time loop; the phone spun flat, its small wobble's
swing against German Wikipedia's linearised ``k`` (derived: the period of
``ω̈ + kω = 0``); the page's throw, the time loop's first and third flip one
period ``T = 4K/a`` of German Wikipedia's elliptic solution apart; the book thrown
nearly perfectly, its turns between flips against Mardešić et al.'s integral for
Dzhanibekov's nut; and the racket's ideal flip against Van Damme et al.'s
``π(1 − 0.0732)``.

The task's references were written from memory. Landau and Lifshitz's *Mechanics*
(§37) could not be read (the archived copy is lent only), so the elliptic
solution is German Wikipedia's "Euler-Kreisel" (after Magnus 1971). Ashbaugh,
Chicone and Cushman's "The twisting tennis racket" (1991) is behind the
publisher's wall; it is named only as Van Damme et al. describe it. Van Damme,
Mardešić and Sugny (2017) and Mardešić et al. (2020, with its supplement) were
read from arXiv, Wheatland et al. (2021) too. The 2020 letter's closed
``ln(4b/c)`` estimate assumes ``ab`` large; for the book (``ab`` = 0.31) it says
8.42 turns where its own integral says 8.17, so the case takes the integral.

What is measured is what the page shows or runs: its time loop
(:func:`advance_to` at the page's step) and its figures. The expected values are
the sources' formulas worked by hand, never the engine's: ``K`` by the checks'
own midpoint sum, the integral by Simpson's rule here.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import elliptic_k_by_sum
from staunlabor.domain.experiments import racket_flip as engine

_URL_RACKET = "https://en.wikipedia.org/wiki/Tennis_racket_theorem"
_URL_KREISEL = "https://de.wikipedia.org/wiki/Euler-Kreisel"
_URL_PHONE = "https://arxiv.org/abs/2011.02024"
_CITE_PHONE = (
    "M. S. Wheatland, T. Murphy, D. Naoumenko, D. van Schijndel, G. Katsifis, “The mobile phone as a free-rotation "
    "laboratory”, Am. J. Phys. 89, 342–348 (2021), arXiv:2011.02024"
)
_URL_DAMME = "https://arxiv.org/abs/1606.08237"
_CITE_DAMME = (
    "L. Van Damme, P. Mardešić, D. Sugny, “The tennis racket effect in a three-dimensional rigid body”, Physica D "
    "338, 17–25 (2017), arXiv:1606.08237"
)
_URL_ORIGIN = "https://arxiv.org/abs/2003.13539"
_CITE_ORIGIN = (
    "P. Mardešić, L. Van Damme, G. J. Gutierrez Guillen, D. Sugny, “Geometric Origin of the Tennis Racket Effect”, "
    "Phys. Rev. Lett. 125, 064301 (2020), arXiv:2003.13539, supplement"
)

_EULER = Source(
    cite="Wikipedia, “Tennis racket theorem”, §Theory",
    url=_URL_RACKET,
    quote="Under torque–free conditions, they take the following form: I₁ω̇₁ = −(I₃−I₂)ω₃ω₂ (1) I₂ω̇₂ = "
    "−(I₁−I₃)ω₁ω₃ (2) I₃ω̇₃ = −(I₂−I₁)ω₂ω₁ (3) Here I₁, I₂, I₃ denote the object's principal moments of inertia, "
    "and we assume I₁ < I₂ < I₃.",
)
_TABLE = Source(
    cite=f"{_CITE_PHONE}, Table I",
    url=_URL_PHONE,
    quote="TABLE I: Properties of the iPhone 8 Plus. m (kg) h (m) w (m) d (m) Ix (kg m2) Iy (kg m2) Iz (kg m2) "
    "0.202 0.1584 0.0781 0.0075 (4.23 ± 0.02) × 10−4 (1.04 ± 0.02) × 10−4 (5.25 ± 0.02) × 10−4",
)
_CUBOID = Source(
    cite=f"{_CITE_PHONE}, §II, Eqs. (10)–(12)",
    url=_URL_PHONE,
    quote="Mobile phones are approximately rectangular cuboids, so the moments of inertia may be approximated by "
    "Ix = (1/12) m (h² + d²), Iy = (1/12) m (w² + d²), and Iz = (1/12) m (h² + w²), where m, h, w and d are the mass, "
    "height, width, and depth of the phone, respectively. For the standard phone shape h > w > d, and hence "
    "Iy < Ix < Iz. The x-axis is the “intermediate axis,” i.e. has the intermediate moment of inertia.",
)
_GROWTH = Source(
    cite=f"{_CITE_PHONE}, §II, Eqs. (19)–(20)",
    url=_URL_PHONE,
    quote="ε̈y/εy = ε̈z/εz = λ² (19) where λ² = (Iz − Ix)(Ix − Iy)/(Iy Iz) ω1² (20) is positive. Equations (19) have "
    "the solutions εy = εy0 e^{|λ|t} and εz = εz0 e^{|λ|t}. If the spin is initially predominantly about the x-axis, "
    "any small perturbations in spin about the other two axes grow exponentially, which is the definition of "
    "instability.",
)
_UNSTABLE = Source(
    cite="Wikipedia, “Tennis racket theorem”, §Unstable rotation around the second principal axis",
    url=_URL_RACKET,
    quote="I₁I₃ω̈₁ = (I₃ − I₂)(I₂ − I₁)(ω₂)²ω₁ i.e. ω̈₁ = (positive quantity)·ω₁ Note that ω₁ is not opposed (and "
    "therefore will grow) and so rotation around the second axis is unstable.",
)
_LINEAR = Source(
    cite="Wikipedia, “Euler-Kreisel”, §Stabilität der Bewegung unsymmetrischer Kreisel",
    url=_URL_KREISEL,
    quote="0 = ω̈₁ − (Θ₂−Θ₃)/Θ₁ · (Θ₃−Θ₁)/Θ₂ · ω₃²ω₁ = ω̈₁ + kω₁ … mit k := (Θ₁−Θ₃)/Θ₂ · (Θ₂−Θ₃)/Θ₁ · ω₃² Falls k "
    "negativ ist, kommt es zu positiver Rückkopplung der Winkelgeschwindigkeiten und damit zum Verlassen der Rotation "
    "um die 3-Achse hin zu einem Taumeln. Falls k positiv ist, ergeben sich periodische Bewegungsformen um die 3-Achse.",
)
_ELLIPTIC = Source(
    cite="Wikipedia, “Euler-Kreisel”, §Bewegungsfunktion des asymmetrischen Kreisels",
    url=_URL_KREISEL,
    quote="Dazu werden die Hauptachsen so nummeriert, dass Θ₁ > Θ₂ > Θ₃ wird. … ergeben sich bei epizykloidischen "
    "Bewegungen, wo L² < 2Θ₂E_rot ist, die Winkelgeschwindigkeiten … mit der Frequenz a und dem elliptischen Modul k "
    "a = √((Θ₂−Θ₃)(2Θ₁E_rot−L²)/(Θ₁Θ₂Θ₃)), k = √((Θ₁−Θ₂)/(Θ₂−Θ₃) · (L²−2Θ₃E_rot)/(2Θ₁E_rot−L²)) … Die Funktionen "
    "sn und cn sind periodisch mit der Periode 4K und dn mit der Periode 2K, … wo K das vollständige elliptische "
    "Integral erster Art ist: K := ∫₀^{π/2} dθ/√(1−k²sin²θ). Die Winkelgeschwindigkeiten ω1,2,3 sind somit "
    "periodisch mit der Periodenlänge T = 4K/a",
)
_INVARIANTS = Source(
    cite="Wikipedia, “Tennis racket theorem”, §Geometric analysis",
    url=_URL_RACKET,
    quote="During motion, both the energy and angular momentum-squared are conserved, thus we have two conserved "
    "quantities: 2E = Σᵢ Iᵢωᵢ², L² = Σᵢ Iᵢ²ωᵢ²",
)
_NUT = Source(
    cite=f"{_CITE_ORIGIN}, §2 and §4",
    url=_URL_ORIGIN,
    quote="We introduce the parameters a = Iy/Iz − 1, b = 1 − Iy/Ix and c = 2IyH/J² − 1, with the constraint "
    "−b < c < a. Note that c measures the signed distance to the separatrix. … After a very large number of rotations "
    "around its central axis, the wing nut flips suddenly around a perpendicular axis. This phenomenon occurs for "
    "rotating trajectories for which c > 0. We have: ∆φ = ∫_{−π/2}^{π/2} (1 − b cos²ψ)/√((a + b cos²ψ)(c + b cos²ψ)) "
    "dψ.",
)
_HANDLE = Source(
    cite=f"{_CITE_ORIGIN}, main text",
    url=_URL_ORIGIN,
    quote="with the convention Iz < Iy < Ix. As displayed in Fig. 1, a tennis racket is a standard example of an "
    "asymmetric rigid body in which the z-axis is along the handle of the racket, y lies in the plane of the head of "
    "the racket and x is orthogonal to the head (See Sup. Sec. I). TRE consists in a 2π-rotation of the body around "
    "the y-axis. The precession of the handle is measured by the angle φ.",
)
_STR = Source(
    cite=f"{_CITE_DAMME}, note [14] and Table 1",
    url=_URL_DAMME,
    quote="A standard tennis racket is the Wilson T-2000. For this racket, the principal moments of inertia are "
    "I1 = 0.121 × 10−2 kg.m2, I2 = 1.638 × 10−2 kg.m2, and I3 = 1.748 × 10−2 kg.m2. This leads to the values of the "
    "parameters: a = 12.5372, b = 0.0629. … Object I1 I2 I3 a b ǫ0 ∆ψ|γ=0 Racket (STR) 1210 16380 17480 12.54 0.06 "
    "0.1150 π(1 − 0.0732)",
)
_FLIP = Source(
    cite=f"{_CITE_DAMME}, §6, Eqs. (16) and (19)",
    url=_URL_DAMME,
    quote="In the symmetric situation, the variation of the twist is given by ∆ψ|∆φ=2π = π − 2ǫ, (16) with ǫ = 0 "
    "corresponding to an exact π- flip. … Note that, without any approximation, the parameter ǫ0 is obtained by "
    "solving the following equation (see A): (√(1 + (b/a) sin²ǫ0) − cos ǫ0)/(√(1 + (b/a) sin²ǫ0) + cos ǫ0) = "
    "e^{−2√(ab)[π + arcsin(√(b/(a+b)) cos ǫ0)]}. (19)",
)

#: The sources' bodies and the page's throws, written out again by hand.
_RACKET = (0.121e-2, 1.638e-2, 1.748e-2)
_PHONE = (0.202, 0.1584, 0.0781, 0.0075)
_BOOK = (0.24, 0.17, 0.03)
_SPIN = 2 * math.pi * 2.0
#: The page's least wobble, 0.0001°, and its start, 3°.
_LEAST = 1e-4
_START = 3.0
#: The growth is read between these moments, where the wobble is still small
#: and the cosh's falling half below a ten-thousandth.
_EARLY = (0.4, 0.8)
#: Simpson's rule over the substituted integral: twice this many intervals.
_SIMPSON = 20_000


def _growth_measured() -> float:
    """``ln(ω₁(t₂)/ω₁(t₁))/(t₂ − t₁)`` from the page's time loop: the racket end
    over end, its wobble the page's least."""
    throw = engine.Throw(wobble_deg=_LEAST)
    first = engine.advance_to(throw, engine.start(throw), _EARLY[0])
    second = engine.advance_to(throw, first, _EARLY[1])
    return math.log(second.w[0] / first.w[0]) / (_EARLY[1] - _EARLY[0])


def _growth_hand() -> float:
    """``λ = Ω·√((Iz − Ix)(Ix − Iy)/(Iy·Iz))`` with the racket's moments: x the
    middle, y the least, z the largest."""
    iy, ix, iz = _RACKET
    return _SPIN * math.sqrt((iz - ix) * (ix - iy) / (iy * iz))


def _swing_hand() -> float:
    """``2π/√k``, ``k = (Θ₁ − Θ₃)/Θ₂·(Θ₂ − Θ₃)/Θ₁·ω₃²`` for a spin about the
    phone's face (its 3-axis here the largest moment)."""
    m, h, w, d = _PHONE
    spun = m * (h * h + w * w) / 12
    one, two = m * (w * w + d * d) / 12, m * (h * h + d * d) / 12
    k = (one - spun) / two * (two - spun) / one * _SPIN * _SPIN
    return 2 * math.pi / math.sqrt(k)


def _period_hand() -> float:
    """``T = 4K/a`` for the page's throw in the source's numbering, ``Θ₁`` the
    largest moment: the racket end over end, 3° towards its handle."""
    t1, t2, t3 = _RACKET[2], _RACKET[1], _RACKET[0]
    w2, w3 = _SPIN * math.cos(math.radians(_START)), _SPIN * math.sin(math.radians(_START))
    two_e = t2 * w2 * w2 + t3 * w3 * w3
    l_sq = (t2 * w2) ** 2 + (t3 * w3) ** 2
    a = math.sqrt((t2 - t3) * (t1 * two_e - l_sq) / (t1 * t2 * t3))
    k = math.sqrt((t1 - t2) / (t2 - t3) * (l_sq - t3 * two_e) / (t1 * two_e - l_sq))
    return 4 * elliptic_k_by_sum(k) / a


def _flips_measured(count: int) -> list[float]:
    """The moments of the page's first ``count`` flips, from its time loop."""
    throw = engine.Throw()
    state, moments = engine.start(throw), []
    while len(moments) < count:
        state = engine.advance_to(throw, state, engine.time_s(state) + 0.01)
        if state.flips > len(moments) and state.last_flip_s is not None:
            moments.append(state.last_flip_s)
    return moments


def _period_measured() -> float:
    first, _second, third = _flips_measured(3)
    return third - first


def _turns_hand() -> float:
    """``Δφ/2π`` by the letter's integral for the book thrown end over end, its
    wobble the page's least: with ``θ = π/2 − ψ`` the narrow peak sits at
    ``θ = 0``; ``θ = √(c/b)·sinh s`` spreads it out, then Simpson's rule over ``s``."""
    length, width, depth = _BOOK
    iz, iy, ix = (width**2 + depth**2) / 12, (length**2 + depth**2) / 12, (length**2 + width**2) / 12
    a, b = iy / iz - 1, 1 - iy / ix
    wz, wy = _SPIN * math.sin(math.radians(_LEAST)), _SPIN * math.cos(math.radians(_LEAST))
    # c = 2·Iy·H/J² − 1, its two equal parts cancelled by hand: only the handle's spin is left.
    c = iz * (iy - iz) * wz * wz / ((iy * wy) ** 2 + (iz * wz) ** 2)
    scale = math.sqrt(c / b)
    top = math.asinh(math.pi / 2 / scale)

    def f(s: float) -> float:
        # cos²ψ = sin²θ, dψ = −dθ = −√(c/b)·cosh s ds.
        sine = math.sin(scale * math.sinh(s)) ** 2
        return (1 - b * sine) / math.sqrt((a + b * sine) * (c + b * sine)) * scale * math.cosh(s)

    h = top / (2 * _SIMPSON)
    total = f(0) + f(top) + sum((4 if n % 2 else 2) * f(n * h) for n in range(1, 2 * _SIMPSON))
    # The integral over [−π/2, π/2] is twice that over [0, π/2].
    return 2 * total * h / 3 / (2 * math.pi)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the racket end over end, two turns a
    second, 3° off, and what the case changes."""
    out: dict[str, float | str] = {
        "shape": "racket",
        "axis": 2.0,
        "spin_hz": 2.0,
        "wobble_deg": _START,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="moments",
        unit="kg·m²",
        # 0.202 kg · (0.1584² + 0.0075²) m² / 12 = 4.233·10⁻⁴ kg·m², the table's 4.23.
        expected=lambda: 4.23e-4,
        measured=lambda: engine.figures(engine.Throw(shape="phone")).moments_kg_m2[1],
        # The table's last digit: half of it over 4.23 is 1.2·10⁻³; the cuboid's own value lies 7·10⁻⁴ off.
        tolerance=1.2e-3,
        sources=(_TABLE, _CUBOID),
        setting=_setting(shape="phone"),
    ),
    Case(
        key="growth",
        unit="1/s",
        # 4π · √((1.748 − 1.638)(1.638 − 0.121)/(0.121 · 1.748)) = 11.16 per second.
        expected=_growth_hand,
        measured=_growth_measured,
        # The time loop's wobble grows as cosh λt, whose falling half e^{−2λt} is 1.3·10⁻⁴ at 0.4 s, and the wobble's
        # own square takes a little of the spin: 3·10⁻⁵ together.
        tolerance=1e-4,
        sources=(_GROWTH, _UNSTABLE, _EULER),
        setting=_setting(wobble_deg=_LEAST),
    ),
    Case(
        key="swing",
        unit="s",
        # The phone spun flat at 2 turns a second: k = (I₁ − I₃)/I₂·(I₂ − I₃)/I₁·Ω², 2π/√k = 0.506 s.
        expected=_swing_hand,
        measured=lambda: engine.figures(engine.Throw(shape="phone", axis=3, wobble_deg=_LEAST)).period_s or 0.0,
        # The page's whole period against the small swing: they part with the wobble's square, 10⁻¹².
        tolerance=1e-9,
        sources=(_LINEAR, _ELLIPTIC),
        derived=True,
        setting=_setting(shape="phone", axis=3.0, wobble_deg=_LEAST),
    ),
    Case(
        key="period",
        unit="s",
        # The page's throw: a = 11.16 per second, k = 0.9985, K = 4.295; 4K/a = 1.539 s.
        expected=_period_hand,
        measured=_period_measured,
        # The time loop's flips, placed linearly within a millisecond's step: 1.5·10⁻⁹ off.
        tolerance=1e-8,
        sources=(_ELLIPTIC, _INVARIANTS, _EULER),
        setting=_setting(),
    ),
    Case(
        key="turns",
        unit="",
        # The book end over end, 0.0001° off: c = 7.6·10⁻¹³, 8.17 turns between flips.
        expected=_turns_hand,
        measured=lambda: engine.figures(engine.Throw(shape="book", wobble_deg=_LEAST)).turns_between or 0.0,
        # The page's steps against Simpson's 40,000 intervals: 4·10⁻¹² apart.
        tolerance=1e-9,
        sources=(_NUT, _HANDLE, _INVARIANTS),
        setting=_setting(shape="book", wobble_deg=_LEAST),
    ),
    Case(
        key="ideal",
        unit="°",
        # π(1 − 0.0732) is 166.824°.
        expected=lambda: 180 * (1 - 0.0732),
        measured=lambda: engine.figures(engine.Throw()).ideal_deg,
        # The table's last digit: half of 0.0001 of π over the flip is 5.4·10⁻⁵.
        tolerance=5.4e-5,
        sources=(_STR, _FLIP),
        setting=_setting(),
    ),
)
