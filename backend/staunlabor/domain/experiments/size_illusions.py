"""Equal by eye (the page ``misjudge``): two lengths are set equal by eye, then the
ruler is laid on, and with arrowheads at the ends the error has a direction that no
repeating takes away.

The visitor sets the right-hand length until it looks like the other one, in four
figures: a line with plain ticks, Müller-Lyer's arrowheads, Ponzo's rails and
Ebbinghaus's circles. In each the length to match is the one that is said to look
longer, so an error above naught is one in the figure's direction.

**The model** (:func:`shift`, :func:`error`), for the arrowheads only, is Bulatov,
Bertulis, Bulatova and Loginovich's (Acta Neurobiol. Exp. 69 (2009) 504): the eye
takes for a line's end not the tip but the centre of mass of what is drawn round
it, weighted by a round Gaussian of width ``σ``. For two wings of length ``w`` that
open by ``α``, with ``c = cos(α/2)``, their equation (8) is

``τ = w·c·(1 − exp(−(w²/2σ²)(1 + c²))) / ((1 + c²)·w·√(π/2)/σ·erf(w/(σ√2)))``.

Three arrowheads bound the two lengths, and each may shift both of its
neighbours: the error is ``A·τ``, ``A`` from 1 to 4, "the most probable values" of
the paper. Everything is counted in lengths of the line to match: the paper's
``σ`` grew with that length (its Table III), so the error in per cent does not hang
on how far off the reader sits. That it holds on a screen seen from half a metre is
this site's assumption: the paper's line was 64 minutes of arc long, about a
degree, seen by one eye in a dark room.

**The numbers.** ``σ`` (:data:`SIGMA_ARCMIN`) and ``A`` (:data:`WEIGHTS`) are the fits to
its four observers' first experiment (Table I), whose means the page starts with:
nothing here is fitted anew.

**Repeating** (:func:`band`). The mean of ``n`` settings that scatter by ``s`` is known
to ``± t·s/√n``, ``t`` Student's 95 % value for ``n − 1`` degrees of freedom. The band
closes round the wrong value, since the shift is in every setting.

**What it leaves out**, and the page says: why the eye should average (Gregory's
reading as corners of rooms, and what speaks against it), Ponzo's and
Ebbinghaus's figures altogether, the line between the arrowheads, which the paper's
figure did not have, learning, and that people differ.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.hermann_grid import erf

#: Bulatov et al. (2009), Table I: the four observers' width of the window, minutes of arc (fitted to the
#: figure of dots), and the weight A for the Müller-Lyer wings; the length they matched, minutes of arc.
SIGMA_ARCMIN = (6.25, 5.62, 6.02, 5.51)
WEIGHTS = (3.66, 2.54, 2.22, 2.91)
LINE_ARCMIN = 64.0
#: Table III, without a fixed gaze: the lines' lengths and the window's width for each observer, minutes of arc.
LENGTHS_ARCMIN = (32.0, 64.0, 96.0)
SIGMAS_BY_LENGTH = ((3.46, 6.3, 9.16), (3.45, 5.26, 7.71), (3.25, 6.14, 8.72))
#: What others measured, each in its own drawings. Müller-Lyer: the mean error of the least and the most deceived of
#: sixteen groups of people, per cent (Segall, Campbell and Herskovits 1963, via Wikipedia). Ebbinghaus: the largest
#: error, per cent, "exceptionally", and in how many of how many drawings no significant one was found (Knol and others 2015). All
#: three in the same people (Axelrod and others 2017): how many, and the mean of a logarithm of the ratio set.
SEGALL_PCT = (1.4, 20.3)
KNOL_MOST_PCT = 10
KNOL_NONE = (9, 27)
AXELROD_PEOPLE = 59
AXELROD_SIZES = {"arrows": 0.41, "circles": 0.32, "rails": 0.15}
#: Student's t, two-sided 95 %, for 1 to 9 degrees of freedom (Wikipedia's table).
T95 = (12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262)
#: As many settings as the page keeps of one figure.
TRIES_MAX = len(T95) + 1
#: The settings' rounds: the length to match and where the other one starts, in the drawing's units; too long and
#: too short in turn, since a setting leans towards its start.
ROUNDS = (
    (170, 215),
    (150, 110),
    (180, 235),
    (160, 122),
    (175, 225),
    (155, 116),
    (165, 212),
    (185, 140),
    (158, 205),
    (172, 128),
)
#: The angles and the wings' lengths the page's charts run over.
ANGLES = tuple(range(20, 341, 5))
WINGS = tuple(k / 100 for k in range(36))


@dataclass(frozen=True)
class Setup:
    #: w: a wing's length, in lengths of the line to match.
    wing: float = 0.25
    #: α: the angle the two wings open by, degrees; above 180 they point the other way.
    angle_deg: float = 90.0
    #: σ: the width of the window the eye averages over, in lengths of the line.
    sigma: float = 0.0914
    #: A: how many shifts of one end make up the error.
    weight: float = 2.83
    #: s: how much one setting scatters, a share of the length; assumed.
    scatter: float = 0.04
    #: n: how many settings are averaged.
    tries: int = 5

    def __post_init__(self) -> None:
        if not 0 <= self.wing <= 0.35:
            raise ValueError("a wing is 0 to 0.35 lines long")
        if not 20 <= self.angle_deg <= 340:
            raise ValueError("the wings open by 20 to 340 degrees")
        if not 0.03 <= self.sigma <= 0.15:
            raise ValueError("the window is 0.03 to 0.15 lines wide")
        if not 1 <= self.weight <= 4:
            raise ValueError("the error is one to four shifts")
        if not 0 <= self.scatter <= 0.2:
            raise ValueError("a setting scatters by 0 to 20 per cent")
        if isinstance(self.tries, bool) or not isinstance(self.tries, int) or not 2 <= self.tries <= TRIES_MAX:
            raise ValueError("two to ten settings are averaged")


def shift(wing: float, angle_deg: float, sigma: float) -> float:
    """``τ``: how far an end's centre of mass lies from its tip, towards the wings' side, in lines."""
    if wing == 0:
        return 0.0
    c = math.cos(math.radians(angle_deg) / 2)
    x = wing / (sigma * math.sqrt(2))
    both = 1 + c * c
    return wing * c * (1 - math.exp(-x * x * both)) / (both * math.sqrt(math.pi) * x * erf(x))


def error(wing: float, angle_deg: float, sigma: float, weight: float) -> float:
    """``A·τ``: by how much too long the other line is set, a share of the line."""
    return weight * shift(wing, angle_deg, sigma)


def band(scatter: float, tries: int) -> float:
    """``t·s/√n``: how far the mean of ``tries`` settings may lie off, at 95 %."""
    return T95[tries - 2] * scatter / math.sqrt(tries)


@dataclass(frozen=True)
class Tries:
    #: How many settings, their mean error, how much they scatter and the mean's band; the last two None for one.
    count: int
    mean: float
    scatter: float | None
    band: float | None


def summary(errors: tuple[float, ...]) -> Tries:
    """What the visitor's settings of one figure come to."""
    n = len(errors)
    if not 1 <= n <= TRIES_MAX:
        raise ValueError("one to ten settings are averaged")
    mean = sum(errors) / n
    if n == 1:
        return Tries(count=1, mean=mean, scatter=None, band=None)
    scatter = math.sqrt(sum((e - mean) ** 2 for e in errors) / (n - 1))
    return Tries(count=n, mean=mean, scatter=scatter, band=band(scatter, n))


@dataclass(frozen=True)
class MisjudgeFigures:
    #: X: how far the wings reach along the line; below naught on the other side of the tip.
    reach: float
    #: τ and A·τ, in lines.
    shift: float
    error: float
    #: The mean of n settings, to ± this, and the band's two ends.
    band: float
    low: float
    high: float


def figures(s: Setup) -> MisjudgeFigures:
    off = error(s.wing, s.angle_deg, s.sigma, s.weight)
    wide = band(s.scatter, s.tries)
    return MisjudgeFigures(
        reach=s.wing * math.cos(math.radians(s.angle_deg) / 2),
        shift=shift(s.wing, s.angle_deg, s.sigma),
        error=off,
        band=wide,
        low=off - wide,
        high=off + wide,
    )


def by_angle(s: Setup, wing: float) -> list[tuple[int, float]]:
    """The error over the wings' angle, for wings of this length."""
    return [(angle, error(wing, angle, s.sigma, s.weight)) for angle in ANGLES]


def by_wing(s: Setup) -> list[tuple[float, float]]:
    """The error over the wings' length, at the setup's angle."""
    return [(wing, error(wing, s.angle_deg, s.sigma, s.weight)) for wing in WINGS]
