"""One flash, two beeps (the page ``soundflash``): how often a sound makes the eye count a flash too many, and why.

Ladan Shams, Yukiyasu Kamitani and Shinsuke Shimojo reported in 2000 that a single flash with two or more beeps
is often seen as two flashes (*Nature* 408, 788; the full account is *Cognitive Brain Research* 14 (2002) 147).
The model here is the one Zhu, Zhang, Beierholm and Shams fitted to 24 people in 2026 (*Psychonomic Bulletin &
Review* 33, "Crossmodal interaction of flashes and beeps across time and number follows Bayesian causal
inference", https://doi.org/10.3758/s13423-026-02857-z, open access): Bayesian causal inference after Körding et
al. (2007), over the number and the time of flashes and beeps.

**The model.** Eye and ear each give a blurred number, ``x_V ~ N(flashes, σ_V²)`` and ``x_A ~ N(beeps, σ_A²)``, and
a blurred time, ``t_V ~ N(0, 60²)`` and ``t_A ~ N(delay, 40²)`` ms. Whoever judges them holds two explanations: one
event made both (believed beforehand with the share ``common``), or two events did. How well each explains the four
readings (:func:`_against`, for numbers and for times) gives the share of belief in one event (:func:`_belief`).
Under one event the best number is the mean of eye, ear and expectation, each weighed by one over its variance
(their equation 11, :func:`fused`); under two, the ear is left out (equation 10). The number seen is the two
answers' mean weighed by belief (equation 12), and it counts as "two" above 1.5.

**The numbers** are the means over those 24 people (their Table 1): ``σ_V`` 0.63, ``σ_A`` 0.33, ``common`` 0.62, the
expected number 1.43 ± 1.33; the times' four are the ones they fixed beforehand.

**One thing done otherwise than printed**: their equation 6 multiplies the numbers' and the times' normalisations,
each summed over the two explanations by itself. Numbers and times share one explanation, so the normalisation here
is the sum over the two explanations of the products, as Bayes' rule has it.

**How it is summed** (:func:`share_two`). They drew random trials; here the share is an integral over the four
blurred readings. The times enter through their difference and their weighed mean, which are independent; over
those and over the ear's number evenly spaced or Gauss–Hermite places are summed, and over the eye's number the
probability on the side above 1.5 is taken from the normal distribution.

**What it leaves out**: people, who differ widely (3 to 86 % in Mishra et al. 2007), while this takes one person
with everybody's mean numbers; other answers than one and two; where in the field of view the flash is, how bright
or how loud; attention, practice and what one has been told; where in the brain it happens. The other way round,
two flashes and one beep, the mean person of the model errs about twice as often as the people measured did.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, replace

#: Table 1 of Zhu et al.: the blur of the eye's and of the ear's number, the belief beforehand in one event, the
#: number expected and its spread.
EYE = 0.63
EAR = 0.33
COMMON = 0.62
EXPECTED = 1.43
EXPECTED_SPREAD = 1.33
#: Fixed by them beforehand, ms: the blur of the eye's and of the ear's time, the time expected and its spread.
EYE_MS = 60.0
EAR_MS = 40.0
EXPECTED_MS = 100.0
EXPECTED_SPREAD_MS = 500.0
#: From one flash or beep to the next: 10 ms long, then 50 ms of rest.
GAP_MS = 60.0
#: What Zhu et al. measured (Results): the share who counted one flash with two beeps, and two flashes with one beep,
#: wrongly, the sound at once and half a second later: one less the accuracies 0.43 and 0.78, 0.71 and 0.89.
MEASURED = {1: (0.57, 0.22), 2: (0.29, 0.11)}
#: Above this a number counts as two.
TWO = 1.5

#: What the sliders and the engine allow.
BLUR_MIN = 0.2
BLUR_MAX = 1.5
DELAY_MAX_MS = 500.0
MOST = 2
#: The chart's delays, ms.
DELAYS_MS = tuple(25.0 * k for k in range(21))

#: The places the integral is summed over: to six deviations either way.
_REACH = 6.0
_PLACES = 17
_CELLS = 80
#: Three-point Gauss–Hermite places, in deviations, and their weights.
_THREE = ((-math.sqrt(3), 1 / 6), (0.0, 2 / 3), (math.sqrt(3), 1 / 6))


@dataclass(frozen=True)
class Trial:
    flashes: int = 1
    beeps: int = 2
    #: How long after the first flash the first beep comes.
    delay_ms: float = 0.0
    #: σ_V and σ_A, in flashes and in beeps.
    eye: float = EYE
    ear: float = EAR
    #: The belief beforehand that one event makes both.
    common: float = COMMON

    def __post_init__(self) -> None:
        if self.flashes not in (1, MOST):
            raise ValueError("there are one or two flashes")
        if self.beeps not in (0, 1, MOST):
            raise ValueError("there are no, one or two beeps")
        if not 0 <= self.delay_ms <= DELAY_MAX_MS:
            raise ValueError(f"the sound comes 0 to {DELAY_MAX_MS:g} ms later")
        if not (BLUR_MIN <= self.eye <= BLUR_MAX and BLUR_MIN <= self.ear <= BLUR_MAX):
            raise ValueError(f"eye and ear are blurred by {BLUR_MIN} to {BLUR_MAX}")
        if not 0 <= self.common <= 1:
            raise ValueError("a belief is a share from 0 to 1")


@dataclass(frozen=True)
class SoundflashFigures:
    #: The share of trials in which the model sees two flashes, and the same without any sound.
    two: float
    alone: float
    #: The belief that one event made both, on average over the trials; None without a sound.
    one_event: float | None
    #: The weights of eye, ear and expectation if one event made both; the ear's is naught without a sound.
    eye_weight: float
    ear_weight: float
    expected_weight: float
    #: The number then seen if eye and ear read rightly.
    fused: float


def onsets(count: int, first_ms: float) -> tuple[float, ...]:
    """When the flashes or the beeps of a trial begin, ms after the first flash."""
    return tuple(first_ms + k * GAP_MS for k in range(count))


def _below(x: float) -> float:
    """The share of a standard normal variable below ``x``."""
    return (1 + math.erf(x / math.sqrt(2))) / 2


def _log_density(x: float, mean: float, variance: float) -> float:
    return -((x - mean) ** 2) / (2 * variance) - math.log(2 * math.pi * variance) / 2


def _against(eye: float, ear: float, var_eye: float, var_ear: float, mean: float, spread: float) -> float:
    """How many times better two separate values explain the two readings than one common value. One value: the
    readings' difference is only blur, and their weighed mean scatters about the expected one."""
    whole = var_eye + var_ear
    mid = (eye * var_ear + ear * var_eye) / whole
    var = spread**2
    one = _log_density(ear - eye, 0.0, whole) + _log_density(mid, mean, var + var_eye * var_ear / whole)
    return math.exp(_log_density(eye, mean, var + var_eye) + _log_density(ear, mean, var + var_ear) - one)


def _belief(common: float, against: float) -> float:
    """Bayes' rule: the belief in one event after the readings."""
    return common / (common + (1 - common) * against)


def weights(eye: float, ear: float | None) -> tuple[float, float, float]:
    """What eye, ear and expectation count for: one over the variance of each, over their sum."""
    sure = (1 / eye**2, 0.0 if ear is None else 1 / ear**2, 1 / EXPECTED_SPREAD**2)
    whole = sum(sure)
    return sure[0] / whole, sure[1] / whole, sure[2] / whole


def fused(trial: Trial, x_eye: float, x_ear: float) -> float:
    """Equations 11 and 10: the best number for these readings if one event made both, or without a sound."""
    w_eye, w_ear, w_expected = weights(trial.eye, trial.ear if trial.beeps else None)
    return w_eye * x_eye + w_ear * x_ear + w_expected * EXPECTED


def _unheard(trial: Trial) -> float:
    """The share of trials that count as two by the eye alone, in closed form."""
    w_eye, _, w_expected = weights(trial.eye, None)
    return 1 - _below(((TWO - w_expected * EXPECTED) / w_eye - trial.flashes) / trial.eye)


def _places() -> tuple[tuple[float, float], ...]:
    """Evenly spaced places in deviations, each with its share of the normal distribution."""
    at = [-_REACH + 2 * _REACH * k / (_PLACES - 1) for k in range(_PLACES)]
    bell = [math.exp(-(u**2) / 2) for u in at]
    return tuple((u, b / sum(bell)) for u, b in zip(at, bell, strict=True))


def _times(trial: Trial) -> list[tuple[float, float]]:
    """The blurred times: how many times each pair speaks against one event, and its share of the trials."""
    v, a = EYE_MS**2, EAR_MS**2
    ear_share = v / (v + a)
    mid, apart = math.sqrt(v * a / (v + a)), math.sqrt(v + a)
    found = []
    for u, w in _places():
        d = trial.delay_ms + u * apart
        for z, share in _THREE:
            m = trial.delay_ms * ear_share + z * mid
            eye, ear = m - ear_share * d, m + (1 - ear_share) * d
            found.append((_against(eye, ear, v, a, EXPECTED_MS, EXPECTED_SPREAD_MS), w * share))
    return found


def _above(numbers: list[float], at: list[float], mass: list[float], trial: Trial) -> float:
    """The share of the eye's readings at which the number seen is above 1.5; ``numbers`` at the places ``at``, below
    each of which lies the share ``mass``; the first and the last stand for all beyond them."""
    total = (1 - mass[-1]) if numbers[-1] > TWO else 0.0
    total += mass[0] if numbers[0] > TWO else 0.0
    for k in range(_CELLS):
        low, high = numbers[k] - TWO, numbers[k + 1] - TWO
        if low > 0 and high > 0:
            total += mass[k + 1] - mass[k]
        elif (low > 0) != (high > 0):
            crossing = at[k] + (at[k + 1] - at[k]) * low / (low - high)
            here = _below((crossing - trial.flashes) / trial.eye)
            total += mass[k + 1] - here if high > 0 else here - mass[k]
    return total


def share_two(trial: Trial) -> tuple[float, float]:
    """The share of trials with a sound in which the model sees two flashes, and its mean belief in one event."""
    step = 2 * _REACH * trial.eye / _CELLS
    at = [trial.flashes - _REACH * trial.eye + k * step for k in range(_CELLS + 1)]
    mass = [_below((x - trial.flashes) / trial.eye) for x in at]
    w_eye, _, w_expected = weights(trial.eye, None)
    two = one_event = 0.0
    times = _times(trial)
    for u, w in _places():
        x_ear = trial.beeps + u * trial.ear
        against = [_against(x, x_ear, trial.eye**2, trial.ear**2, EXPECTED, EXPECTED_SPREAD) for x in at]
        both = [fused(trial, x, x_ear) for x in at]
        only = [w_eye * x + w_expected * EXPECTED for x in at]
        for by_time, share in times:
            belief = [_belief(trial.common, a * by_time) for a in against]
            numbers = [b * f + (1 - b) * o for b, f, o in zip(belief, both, only, strict=True)]
            two += w * share * _above(numbers, at, mass, trial)
            mean = sum((belief[k] + belief[k + 1]) / 2 * (mass[k + 1] - mass[k]) for k in range(_CELLS))
            one_event += w * share * mean
    return two, one_event


def figures(trial: Trial) -> SoundflashFigures:
    """The page's numbers for one kind of trial."""
    alone = _unheard(trial)
    two, one_event = share_two(trial) if trial.beeps else (alone, None)
    w_eye, w_ear, w_expected = weights(trial.eye, trial.ear if trial.beeps else None)
    return SoundflashFigures(
        two=two,
        alone=alone,
        one_event=one_event,
        eye_weight=w_eye,
        ear_weight=w_ear,
        expected_weight=w_expected,
        fused=fused(trial, trial.flashes, trial.beeps),
    )


def miscounted(trial: Trial, flashes: int) -> tuple[float, ...]:
    """The chart: over its delays, how often the number of flashes is seen wrongly with the other number of beeps:
    one flash with two beeps, or two flashes with one."""
    shares = []
    for delay_ms in DELAYS_MS:
        kind = replace(trial, flashes=flashes, beeps=MOST + 1 - flashes, delay_ms=delay_ms)
        two = share_two(kind)[0]
        shares.append(two if flashes == 1 else 1 - two)
    return tuple(shares)
