"""An egg under load (the page ``eggstrength``): what one hen's egg carries on its tip, pressed from outside or pushed from within, and how
many of them bear a person.

The exhibit is the top of an egg, cut open and much enlarged. A small round spot of the shell is pressed: from outside by a sole or a
finger, or from inside, where a chick would peck. The same force bends the shell the same way round or the other, and only one of the two
opens it.

**The shell** is a thin ball of radius ``R`` and thickness ``t``, elastic, the load spread evenly over a circle ``b`` across. Near the load
it bends over the length ``l = √(R·t)/(12·(1 − ν²))^¼``, a millimetre and a half; further out it carries by its curve alone. The shallow
shell's equation, ``D·∇⁴w + E·t·w/R² = p`` (E. Reissner, *J. Math. Phys.* 25, 1946), is solved by Kelvin's functions ker and kei; the
stresses are those of the bending, ``±6M/t²`` at the surfaces, and of the push in the shell, ``N/t``. Every stress is ``F/t²`` times a number
that depends on the distance in units of ``l`` alone and, at the load itself, on the spot. The dent of a point load is Reissner's
``F·R/(8·√(κ·Y))``, as Sun and Paulose quote it (arXiv 2103.06307, eq. 3.4).

**When it breaks** is what F. Liu and others found on hens' eggs (*Acta Biomaterialia* 178, 2024, 233-243; arXiv 2211.00190). The shell
cracks where the pull reaches its strength, 19.9 MPa. *From inside* the greatest pull is on the outer face, right over the load, and that
crack goes through. *From outside* it is on the inner face, under the load; that crack begins early too, but runs into shell that is
pressed together and stops. The egg breaks only when the outer face, some way beside the load, is pulled as hard: with many times the
force. The pull there is as great all round, in a ring, and acts round the ring: so one crack begins at one place of it and runs away from
the load. That the first crack stops is taken from them, not worked out here. When it begins the model gets poorly: they find 480 MPa on
the inner face at 49 N, this shell 288, so by theirs it would begin at about 2 N and not at 3.4.

**Standing on eggs** divides the weight evenly among the eggs.

**The page's start** (:class:`Egg`) is ours but for the thickness, 0.38 mm (the same paper): a blunt end of 18 mm radius (I. Křivánek and
others, *Acta Univ. Agric. Silvic. Mendel. Brun.* 64, 2016, table II: 16 to 18 mm), a spot 1 mm across, a person of 75 kg on 24 eggs.

**What it leaves out.** The scatter among eggs, the pores and flaws, the membrane inside, the grain of the shell, which is weaker on its
inner side; blows; a spot that grows with the force; the shape beyond a ball. Dents not small against the thickness. A load that shifts from egg
to egg.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G = 9.80665
#: The shell's strength in tension and its modulus, MPa, and Poisson's ratio (Liu and others 2024).
STRENGTH_MPA = 19.9
YOUNG_MPA = 30_000.0
POISSON = 0.3
#: Who presses: a person standing on several eggs, a force from outside on one, a force from within.
WAYS = ("stand", "press", "peck")
#: The bounds: the shell's thickness, the radius of its curve, the spot's width, the force, the person, the eggs.
THICKNESS_MM = (0.25, 0.5)
RADIUS_MM = (14.0, 40.0)
SPOT_MM = (0.5, 3.0)
FORCE_N = (0.0, 200.0)
PERSON_KG = (20.0, 120.0)
EGGS = (6, 60)
#: How far from the load the greatest pull is looked for, and in what steps, in units of the bending length.
REACH = 8.0
STEP = 0.05
#: Terms of Kelvin's series: enough up to twelve bending lengths.
TERMS = 45
EULER = 0.5772156649015329


@dataclass(frozen=True)
class Egg:
    #: One of :data:`WAYS`.
    way: str = "stand"
    #: t.
    thickness_mm: float = 0.38
    #: R: how round the shell is where it is pressed.
    radius_mm: float = 18.0
    #: b: the width of the spot that is pressed.
    spot_mm: float = 1.0
    #: F, for one egg; not used by a person standing.
    force_n: float = 10.0
    person_kg: float = 75.0
    eggs: int = 24

    def __post_init__(self) -> None:
        for name, (least, most) in (
            ("thickness_mm", THICKNESS_MM),
            ("radius_mm", RADIUS_MM),
            ("spot_mm", SPOT_MM),
            ("force_n", FORCE_N),
            ("person_kg", PERSON_KG),
            ("eggs", EGGS),
        ):
            if not least <= getattr(self, name) <= most:
                raise ValueError(f"{name} must be {least:g} to {most:g}")
        if self.way not in WAYS:
            raise ValueError(f"the egg is loaded one of these ways: {', '.join(WAYS)}")
        if self.eggs != int(self.eggs):
            raise ValueError("eggs come whole")


@dataclass(frozen=True)
class EggFigures:
    #: What one egg bears.
    force_n: float
    #: The greatest pull on the shell's outer and on its inner face.
    outer_mpa: float
    inner_mpa: float
    #: How far from the load, along the shell, the ring lies where an egg pressed from outside breaks.
    ring_mm: float
    #: How deep the load dents the shell.
    dent_mm: float
    #: The force that begins the first crack, and the one that breaks the egg.
    crack_n: float
    break_n: float
    #: ``whole``, ``cracked`` (inside, unseen) or ``broken``.
    state: str
    #: The fewest eggs that would bear the person; naught where nobody stands.
    fewest: int


def _kelvin(x: float) -> tuple[float, ...]:
    """ber, bei, ker, kei at ``x``, then their slopes, each divided by ``x``."""
    ber = bei = kr = ki = ber1 = bei1 = kr1 = ki1 = 0.0
    log, term, psi = math.log(x / 2), 1.0, -EULER
    for k in range(TERMS):
        signed = -term if k % 4 > 1 else term
        slope = signed * 2 * k / x**2
        if k % 2 == 0:
            ber, ber1, kr, kr1 = ber + signed, ber1 + slope, kr + signed * psi, kr1 + slope * psi
        else:
            bei, bei1, ki, ki1 = bei + signed, bei1 + slope, ki + signed * psi, ki1 + slope * psi
        psi += 1 / (k + 1)
        term *= x**2 / 4 / (k + 1) ** 2
    quarter = math.pi / 4
    return (
        ber,
        bei,
        kr - log * ber + quarter * bei,
        ki - log * bei - quarter * ber,
        ber1,
        bei1,
        kr1 - ber / x**2 - log * ber1 + quarter * bei1,
        ki1 - bei / x**2 - log * bei1 - quarter * ber1,
    )


def _field(x: float, m: float) -> tuple[float, float, float, float]:
    """The even load on a circle of radius ``m`` at the distance ``x``, in bending lengths: the real and the imaginary part of
    ``K₀(√i·x)`` averaged over the circle, and their slopes over ``x``."""
    ber_m, bei_m, ker_m, kei_m = _kelvin(m)[4:]
    if x >= m:
        a, b = 2 * bei_m, -2 * ber_m
        ker, kei, ker1, kei1 = (*_kelvin(x)[2:4], *_kelvin(x)[6:])
        return a * ker - b * kei, a * kei + b * ker, a * ker1 - b * kei1, a * kei1 + b * ker1
    a, b = 2 * kei_m, -2 * ker_m
    # At the middle itself ber is 1 and bei naught, their slopes over x naught and a half.
    ber, bei, ber1, bei1 = (*_kelvin(x)[:2], *_kelvin(x)[4:6]) if x > 0 else (1.0, 0.0, 0.0, 0.5)
    return a * ber - b * bei, a * bei + b * ber - 2 / m**2, a * ber1 - b * bei1, a * bei1 + b * ber1


def _bending_mm(egg: Egg) -> float:
    """l: the length over which the shell bends."""
    return math.sqrt(egg.radius_mm * egg.thickness_mm) / (12 * (1 - POISSON**2)) ** 0.25


def pulls_mpa(egg: Egg, force_n: float, at_mm: float) -> tuple[float, float]:
    """The greatest pull on the outer and on the inner face, ``at_mm`` along the shell from the load; negative where the shell is pressed
    together in every direction."""
    long = _bending_mm(egg)
    x, m = at_mm / long, egg.spot_mm / 2 / long
    re, im, re1, im1 = _field(x, m)
    # The bending moments along the slope and round the ring, then the push in the shell, all for F/2π.
    along, round_ = re - im1 + POISSON * im1, im1 + POISSON * (re - im1)
    push = -(re1 + 1 / max(x, m) ** 2)
    skin = math.sqrt(12 * (1 - POISSON**2))
    scale = force_n / (2 * math.pi * egg.thickness_mm**2) * (-1.0 if egg.way == "peck" else 1.0)
    outer = [scale * (skin * n - 6 * b) for n, b in ((push, along), (im - push, round_))]
    inner = [scale * (skin * n + 6 * b) for n, b in ((push, along), (im - push, round_))]
    return max(outer), max(inner)


def _greatest(egg: Egg, face: int) -> tuple[float, float]:
    """The greatest pull on one face, 0 the outer, for a force of 1 N, and how far from the load it is."""
    long = _bending_mm(egg)

    def pull(x: float) -> float:
        return pulls_mpa(egg, 1.0, x * long)[face]

    best = max(range(round(REACH / STEP) + 1), key=lambda k: pull(k * STEP))
    if best == 0:
        return pull(0.0), 0.0
    low, high = (best - 1) * STEP, (best + 1) * STEP
    for _ in range(16):
        third = (high - low) / 3
        if pull(low + third) < pull(high - third):
            low += third
        else:
            high -= third
    x = (low + high) / 2
    return pull(x), x * long


def figures(egg: Egg) -> EggFigures:
    """The page's numbers for ``egg``."""
    weight = egg.person_kg * G
    force = weight / egg.eggs if egg.way == "stand" else egg.force_n
    (outer, outer_at), (inner, inner_at) = _greatest(egg, 0), _greatest(egg, 1)
    # Wherever the pull is greatest the first crack begins; the egg breaks once the outer face gives.
    crack, breaks = STRENGTH_MPA / max(outer, inner), STRENGTH_MPA / outer
    long = _bending_mm(egg)
    stiff = YOUNG_MPA * egg.thickness_mm**3 / (12 * (1 - POISSON**2))
    sag = -_field(0.0, egg.spot_mm / 2 / long)[1]
    return EggFigures(
        force_n=force,
        outer_mpa=force * outer,
        inner_mpa=force * inner,
        ring_mm=max(outer_at, inner_at),
        dent_mm=force * long**2 / (2 * math.pi * stiff) * sag,
        crack_n=crack,
        break_n=breaks,
        state="broken" if force >= breaks else "cracked" if force >= crack else "whole",
        fewest=math.floor(weight / breaks) + 1 if egg.way == "stand" else 0,
    )
