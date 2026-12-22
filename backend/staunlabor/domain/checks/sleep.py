"""Why one gets tired, checked: the hour one is sleepiest at in a night without
sleep, the sleep after such a night against an ordinary one, and the sleep begun at
seven in the evening after 36 hours awake, against six men in Stockholm who slept
at seven times of day until they woke by themselves; the sleep a night shift costs,
against locomotive engineers; the day of somebody without an inner clock, from the
two time constants by hand; and the usual night, solved by hand from its two ends.

The task's references were written from memory. Borbély's paper of 1982 and the one
by Daan, Beersma and Borbély of 1984 were not read, the latter but for its abstract;
their equations and numbers are read in four papers that state them. Åkerstedt and
Gillberg's paper in *Sleep* 4 (1981) was read as an abstract; the lengths of sleep
come from their report of the same experiment to a symposium, in the open archive of
the American CDC, whose Fig. 3 draws them without printing them: the minutes are read
off the curve by this site.

What is measured is the engine's :func:`~staunlabor.domain.experiments.sleep_two_process.figures`,
:func:`~staunlabor.domain.experiments.sleep_two_process.displaced` and
:func:`~staunlabor.domain.experiments.sleep_two_process.week`, the numbers the page
shows through its port (``simulate/sleep.ts``, held to the engine by
``engine-cases.json``). The expected values are the measurements, or the model's
numbers written out again and worked by hand.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import sleep_two_process as engine

_CITE_STOCKHOLM = (
    "T. Åkerstedt, M. Gillberg, The circadian pattern of unrestricted sleep and its relation to body temperature, "
    "hormones, and alertness, in The Twenty-Four Hour Workday: Proceedings of a Symposium on Variations in "
    "Work-Sleep Schedules (1981)"
)
_URL_STOCKHOLM = "https://stacks.cdc.gov/view/cdc/179883/cdc_179883_DS1.pdf"

_DISPLACED = Source(
    cite="T. Åkerstedt, M. Gillberg, The circadian variation of experimentally displaced sleep, Sleep 4, 159 (1981), "
    "abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/7256076/",
    quote="Maxima occurred after bedtimes at 1900 hr and 2300 hr, while the minima occurred after bedtimes at 0700 hr "
    "and 1100 hr. … Ratings of sleepiness showed a highly significant circadian variation peaking between 0500 hr and "
    "0700 hr.",
)
_HALF = Source(
    cite=f"{_CITE_STOCKHOLM}, p. 610",
    url=_URL_STOCKHOLM,
    quote="Sleep length showed a highly significant circadian variation with maximum sleep following after evening "
    "bed-times. Sleep after morning bedtimes was reduced to approximately half.",
)
_FIGURE = Source(
    cite=f"{_CITE_STOCKHOLM}, Fig. 3 and p. 612",
    url=_URL_STOCKHOLM,
    quote="Means of different sleep parameters for a group of 6 subjects sleeping at 7 different times of day. Values "
    "plotted at bedtimes. … As to TST, the fact that sleep at 1900 h (condition F, see Figure 2) was longer than sleep "
    "at 2300 h (condition G) suggests that recovery sleep from sleep deprivation may be cut short by the rising "
    "arousal rhythm in the morning",
)
_ENGINEERS = Source(
    cite="L. Torsvall, T. Åkerstedt, M. Gillberg, Age, sleep and irregular workhours, Scand. J. Work Environ. Health 7, "
    "196 (1981), abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/20120585/",
    quote="Day sleep (after night work) and night sleep (after day work) were studied in two groups of locomotive "
    "engineers aged 25-35 and 50-60 a, respectively. … For both groups day sleep was reduced by approximately 3.3 h",
)
_MODEL = Source(
    cite="S. Daan, D. G. M. Beersma, A. A. Borbély, Timing of human sleep: recovery process gated by a circadian "
    "pacemaker, Am. J. Physiol. 246, R161 (1984), abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/6696142/",
    quote="Sleep onset is triggered when S approaches an upper threshold (H); awakening occurs when S reaches a lower "
    "threshold (L). The thresholds show a circadian rhythm controlled by a single circadian pacemaker.",
)
_EQUATIONS = Source(
    cite="A. C. Skeldon, D.-J. Dijk, G. Derks, Mathematical models for sleep-wake dynamics, PLoS ONE 9, e103877 (2014), "
    "eqs (1)–(4)",
    url="https://arxiv.org/abs/1311.1734",
    quote="The two-process model considers a homeostatic pressure H(t) that decreases exponentially during sleep, "
    "H(t) = H0 e^((t0−t)/χs) and increases during wake, H = µ + (H0 − µ)e^((t0−t)/χw). … Switching between wake and "
    "sleep occurs when the homeostatic pressure H(t) reaches an upper threshold",
)
_NUMBERS = Source(
    cite="M. H. Hagenauer, T. M. Lee, Adolescent sleep patterns in humans and laboratory animals, Horm. Behav. 64, 270 "
    "(2013), Fig. 2",
    url="https://pmc.ncbi.nlm.nih.gov/articles/PMC4780325/",
    quote="with a time constant of τi = 18.18 h … with a time constant of τd = 4.2 h … a sinusoidal lower “wake "
    "threshold” (L, blue, average value of 0.17) … upper “sleep threshold” (U, red, average value of 0.67) … with a "
    "rhythm amplitude of A = 0.12",
)
_WAVE = Source(
    cite="P. Rajdev et al., A unified mathematical model to quantify performance impairment for both chronic sleep "
    "restriction and total sleep deprivation, J. Theor. Biol. 331, 66 (2013), eq. (2)",
    url="https://bhsai.org/pubs/Rajdev_2013_A_Unified_Mathematical_Model.pdf",
    quote="where ai, i = 1,…, 5, represent the amplitude of the five harmonics of the circadian process (a1 = 0.97, "
    "a2 = 0.22, a3 = 0.07, a4 = 0.03, and a5 = 0.001)",
)

#: The model's numbers, written out again by hand.
_RISE, _FALL = 18.18, 4.2
_UPPER, _LOWER, _SWING = 0.67, 0.17, 0.12
_SHARES = (0.97, 0.22, 0.07, 0.03, 0.001)

_USUAL = engine.Sleeper(what="usual")
_NIGHT = engine.Sleeper(what="awake", awake_h=24.0)
_SHIFTS = engine.Sleeper(what="shift", nights=4.0)
_CLOCKLESS = engine.Sleeper(what="usual", swing=0.0)


def _setting(what: str, hour: float, swing: float = _SWING, **more: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the sleeper of Daan's numbers, the case's
    disturbance, and the hour of the week shown."""
    return {"rise_h": _RISE, "fall_h": _FALL, "swing": swing, "what": what, "hour": hour, **more}


def _wave(hour: float) -> float:
    return sum(a * math.sin(2 * math.pi * k * (hour - 8.6) / 24) for k, a in enumerate(_SHARES, start=1))


def _usual_by_hand() -> float:
    """The night's length from its two ends: falling asleep at ``b`` and waking at
    ``w`` lie on the thresholds, and the pressure climbs from the one to the other in
    ``24 − (w − b)`` hours. For every ``b`` the evening before, ``w`` follows from the
    fall; halving finds the ``b`` the day leads back to."""

    def woken(b: float) -> float:
        early, late = b, b + 16.0
        for _ in range(60):
            w = (early + late) / 2
            asleep = (_UPPER + _SWING * _wave(b)) * math.exp((b - w) / _FALL) > _LOWER + _SWING * _wave(w)
            early, late = (w, late) if asleep else (early, w)
        return early

    def over(b: float) -> float:
        w = woken(b)
        rested = 1 - _LOWER - _SWING * _wave(w)
        return 1 - rested * math.exp(-(b + 24 - w) / _RISE) - (_UPPER + _SWING * _wave(b))

    low, high = -3.0, 1.0
    for _ in range(60):
        middle = (low + high) / 2
        low, high = (low, middle) if over(middle) > 0 else (middle, high)
    return woken(low) - low


def _clockless_day() -> float:
    beds = [x.start for x in engine.week(_CLOCKLESS) if x.asleep]
    return beds[2] - beds[1]


def _shorter_by_day() -> float:
    f = engine.figures(_SHIFTS)
    return (f.usual_h or 0.0) - (f.next_h or 0.0)


CASES: tuple[Case, ...] = (
    Case(
        key="sleepiest",
        unit="h",
        # Between five and seven in the morning: the middle, six.
        expected=lambda: 6.0,
        measured=lambda: engine.figures(_NIGHT).sleepiest_at % 24,
        # An hour either way, a sixth.
        tolerance=1 / 6,
        sources=(_DISPLACED,),
        setting=_setting("awake", 53.7, awake_h=24.0),
    ),
    Case(
        key="morning",
        unit="",
        # "Approximately half"; Fig. 3 itself draws 264 of 486 minutes, 0.54.
        expected=lambda: 0.5,
        measured=lambda: engine.displaced(_USUAL, 24.0) / engine.displaced(_USUAL, 16.0),
        # A word for a number: anything from 0.4 to 0.6 would be called so.
        tolerance=0.2,
        sources=(_HALF, _DISPLACED),
        setting=_setting("awake", 59.2, awake_h=24.0),
    ),
    Case(
        key="evening",
        unit="h",
        # The top of the curve in Fig. 3: 672 minutes.
        expected=lambda: 672 / 60,
        measured=lambda: engine.displaced(_USUAL, 36.0),
        # The standard error drawn there reaches down to some 632 minutes: 6 %.
        tolerance=0.06,
        sources=(_FIGURE, _DISPLACED),
        setting=_setting("awake", 78.0, awake_h=36.0),
    ),
    Case(
        key="engineers",
        unit="h",
        expected=lambda: 3.3,
        measured=_shorter_by_day,
        # "Approximately", and their shifts ended at hours of their own: to bed an hour
        # earlier or later changes the sleep by day by some 0.3 h, a tenth; half as much again.
        tolerance=0.15,
        sources=(_ENGINEERS,),
        setting=_setting("shift", 58.4, nights=4.0),
    ),
    Case(
        key="clockless",
        unit="h",
        # Awake 18.18·ln(0.83/0.33) = 16.77 h, asleep 4.2·ln(0.67/0.17) = 5.76 h.
        expected=lambda: _RISE * math.log((1 - _LOWER) / (1 - _UPPER)) + _FALL * math.log(_UPPER / _LOWER),
        measured=_clockless_day,
        # Both are exact; the halving stops at some 10⁻¹³.
        tolerance=1e-9,
        sources=(_EQUATIONS, _NUMBERS),
        setting=_setting("usual", 37.9, swing=0.0),
        derived=True,
    ),
    Case(
        key="usual",
        unit="h",
        # Asleep at 22:57, awake at 7:00: 8.06 h.
        expected=_usual_by_hand,
        measured=lambda: engine.figures(_USUAL).usual_h or 0.0,
        # Three weeks have settled the habit to some 10⁻¹³.
        tolerance=1e-9,
        sources=(_MODEL, _EQUATIONS, _NUMBERS, _WAVE),
        setting=_setting("usual", 55.0),
        derived=True,
    ),
)
