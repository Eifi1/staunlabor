"""The rock that seems to climb, checked against A. Wohlgemuth's stop-watch of 1911: his
after-effects after 20 and 120 s, which the model's two numbers were chosen for; after
30 s, with another apparatus and another observer, and after two opposite movements in a
row, which they were not; the tiredness after one time constant, against Wikipedia's
63.2 %; and the shortest look that leaves anything, by stepping the law (derived).

The task's references were written from memory. Hershenson's papers (1989, 1993) are
behind a paywall, only their abstracts were read (Europe PMC): they give the square-root
law but no seconds, so nothing here is held to them. Mather, Verstraten and Anstis's
book of 1998 was not read. Wohlgemuth's monograph and Addams's letter were read from
their scans at the Internet Archive.

The expected values are the sources' own seconds, or the law stepped by hand, never the
engine's closed forms.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import motion_aftereffect as engine

_BOOK = "https://archive.org/details/onaftereffectofs01wohl/page/"
_CITE = "A. Wohlgemuth, On the after-effect of seen movement (Cambridge 1911), "

_EXP_25 = Source(
    cite=_CITE + "experiment 25, p. 74",
    url=_BOOK + "74/mode/1up",
    quote="With considerable intervals of rest I noted the duration of the after-effect on long exposures of 120 "
    "seconds, and of short exposures of 20 seconds. Exposure of 120 sec. yielded an average after-effect of 20 sec.",
)
_EXP_26 = Source(
    cite=_CITE + "experiment 26, p. 75",
    url=_BOOK + "75/mode/1up",
    quote="By preliminary experiments, made at intervals, I obtained the following average durations of the "
    "after-effect. Stimulation for 20 sec. yielded an after-effect of 17 sec.",
)
_SHORT = Source(
    cite=_CITE + "experiment 26, p. 75 (the rows of its table written out)",
    url=_BOOK + "75/mode/1up",
    quote="[Stimulation for] 5 [sec. yielded an after-effect of] 2—3 [sec.] … 2 [sec.] no appreciable after-effect.",
)
_NIL = Source(
    cite=_CITE + "experiment 26, p. 75",
    url=_BOOK + "75/mode/1up",
    quote="I stimulated by a movement in one direction and succeeded this immediately by a shorter movement in the "
    "opposite direction, noting the effect. (1) Stimulation by + movement for 20 sec. followed immediately by "
    "[−] movement for 10 [sec.] After-effect nil.",
)
_EXP_1 = Source(
    cite=_CITE + "experiment 1, p. 30",
    url=_BOOK + "30/mode/1up",
    quote="The stimulation time was 30 secs. … Observer W. In the preliminary experiments, the durations of the "
    "after-effect were respectively 21, 17, 20, 19, and 18 seconds.",
)
_CONSTANT = Source(
    cite="Wikipedia, “Time constant”",
    url="https://en.wikipedia.org/wiki/Time_constant",
    quote="In an increasing system, the time constant is the time for the system's step response to reach "
    "1 − 1/e ≈ 63.2% of its final (asymptotic) value (say from a step increase).",
)
_BALANCE = Source(
    cite="Wikipedia, “Motion aftereffect”, §Explanation",
    url="https://en.wikipedia.org/wiki/Motion_aftereffect",
    quote="Neural adaptation of neurons stimulated by downward movement reduces their baseline activity, tilting the "
    "balance in favor of upward movement.",
)

#: The page's two chosen numbers, written out again by hand.
_TIRE_S = 15.0
_NOTICE = 0.25
#: Observer W.'s five after-effects.
_OBSERVER_W = (21, 17, 20, 19, 18)


def _stepped_look_s() -> float:
    """How long ``τ·a' = 1 − a`` takes from 0 to a quarter, by midpoint steps of a millisecond."""
    a, steps, dt = 0.0, 0, 1e-3
    while a < _NOTICE:
        middle = a + dt / 2 * (1 - a) / _TIRE_S
        a += dt * (1 - middle) / _TIRE_S
        steps += 1
    return steps * dt


def _setting(down_s: float, up_s: float = 0.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the look, and the page's own two numbers."""
    return {"down_s": down_s, "up_s": up_s, "tire_s": _TIRE_S, "notice": _NOTICE}


CASES: tuple[Case, ...] = (
    Case(
        key="twenty",
        unit="s",
        expected=lambda: 17.0,
        # 15·ln((1 − e^(−20/15))/0.25) = 16.2 s, between his 17 and his 16 in experiment 25.
        measured=lambda: engine.figures(engine.Look(down_s=20.0)).lasts_s,
        # His own two averages for 20 s lie 1 s apart, 6 %.
        tolerance=0.06,
        sources=(_EXP_26,),
        setting=_setting(20.0),
    ),
    Case(
        key="two_minutes",
        unit="s",
        expected=lambda: 20.0,
        # 15·ln((1 − e^(−8))/0.25) = 20.8 s.
        measured=lambda: engine.figures(engine.Look(down_s=120.0)).lasts_s,
        # As for 20 s: a second, 5 %.
        tolerance=0.05,
        sources=(_EXP_25,),
        setting=_setting(120.0),
    ),
    Case(
        key="thirty",
        unit="s",
        # (21 + 17 + 20 + 19 + 18)/5 = 19 s.
        expected=lambda: sum(_OBSERVER_W) / len(_OBSERVER_W),
        # 15·ln((1 − e^(−2))/0.25) = 18.6 s.
        measured=lambda: engine.figures(engine.Look()).lasts_s,
        # The five runs lie up to 2 s from their mean, 11 %.
        tolerance=0.11,
        sources=(_EXP_1,),
        setting=_setting(30.0),
    ),
    Case(
        key="undone",
        unit="s",
        expected=lambda: 0.0,
        # a↓ = 0.378, a↑ = 0.487: 0.108 apart, less than a quarter.
        measured=lambda: engine.figures(engine.Look(down_s=20.0, up_s=10.0)).lasts_s,
        # Nothing is nothing.
        tolerance=1e-12,
        sources=(_NIL,),
        setting=_setting(20.0, 10.0),
    ),
    Case(
        key="constant",
        unit="",
        # The source's rounded 63.2 %.
        expected=lambda: 0.632,
        measured=lambda: engine.figures(engine.Look(down_s=15.0)).down,
        # Half its last digit: 0.0005 of 0.632.
        tolerance=0.0008,
        sources=(_CONSTANT,),
        setting=_setting(15.0),
    ),
    Case(
        key="shortest",
        unit="s",
        # Stepped: 4.315 s, between Wohlgemuth's 2 s, nothing, and 5 s, two to three seconds.
        expected=_stepped_look_s,
        measured=lambda: engine.figures(engine.Look()).least_look_s,
        # A step of a millisecond in 4.3 s.
        tolerance=3e-4,
        sources=(_BALANCE, _SHORT),
        derived=True,
        setting=_setting(5.0),
    ),
)
