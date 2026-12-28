"""How long a password holds, checked by hand: the entropies the sources print, the 252 days of a columnist of 2012, four words against eight
characters, six words against a graphics card, and the habit's 22 bits against what was measured on 70 million real passwords.

What is measured is the engine's (``password_entropy.py``), which the browser port (``simulate/password.ts``) is held to.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import password_entropy as engine

_FAQ = "A. G. Reinhold, “The Diceware Passphrase FAQ”"
_FAQ_URL = "https://theworld.com/~reinhold/dicewarefaq.html"
_WIKI = "Wikipedia, “Password strength”"
_WIKI_URL = "https://en.wikipedia.org/wiki/Password_strength"
_SHA256 = engine.RATES["sha256"]

CASES: tuple[Case, ...] = (
    Case(
        key="letters",
        unit="bit",
        expected=lambda: 47.0,
        measured=lambda: engine.figures(engine.Setup(kind="lower", length=10)).characters.bits,
        # The source gives one decimal: 47.004.
        tolerance=0.0011,
        sources=(
            Source(
                cite=_FAQ,
                url=_FAQ_URL,
                quote="if you make a passphrase by choosing 10 letters at random, the entropy is 10*log2(26) = 47.0 bits.",
            ),
        ),
        setting={"kind": "lower", "length": 10},
    ),
    Case(
        key="five_words",
        unit="bit",
        expected=lambda: 64.6,
        measured=lambda: engine.figures(engine.Setup(words=5)).words.bits,
        # The source gives one decimal: 64.62.
        tolerance=0.0008,
        sources=(
            Source(
                cite=_FAQ,
                url=_FAQ_URL,
                quote="A five-word Diceware passphrase has an entropy of at least 64.6 bits; six words have 77.5 bits, seven words 90.4 bits",
            ),
        ),
        setting={"words": 5},
    ),
    Case(
        key="alphanumeric",
        unit="d",
        # Two mean times are the time for all; the source gives whole days, cut off.
        expected=lambda: 252.0,
        measured=lambda: 2 * engine.figures(engine.Setup(kind="letters_digits", rate=1e7)).characters.mean_s / 86_400,
        tolerance=0.004,
        sources=(
            Source(
                cite=_WIKI + ", after W. Cheswick, “Rethinking Passwords” (2012)",
                url=_WIKI_URL,
                quote="password security predominantly emphasized an alpha-numeric password of eight characters or more. Such a password, it "
                "was deduced, could resist ten million attempts per second for a duration of 252 days.",
            ),
        ),
        setting={"kind": "letters_digits", "length": 8, "rate": 1e7},
    ),
    Case(
        key="habit",
        unit="bit",
        expected=lambda: 20.0,
        measured=lambda: engine.figures(engine.Setup(digits=1)).habit.bits,
        # A model's assumed list against "about 20" measured on people: 22.2.
        tolerance=0.15,
        sources=(
            Source(
                cite="J. Bonneau, “The science of guessing: analyzing an anonymized corpus of 70 million passwords” (IEEE Symposium on "
                "Security and Privacy, 2012)",
                url="https://www.jbonneau.com/doc/B12-IEEESP-analyzing_70M_anonymized_passwords.pdf",
                quote="we estimate that passwords provide fewer than 10 bits of security against an online, trawling attack, and only about 20 "
                "bits of security against an optimal offline dictionary attack.",
            ),
            Source(
                cite="NIST Special Publication 800-63B-4, “Digital Identity Guidelines: Authentication and Authenticator Management”, appendix A",
                url="https://pages.nist.gov/800-63-4/sp800-63b.html",
                quote="a user who might have chosen “password” as their password would be relatively likely to choose “Password1” if required to "
                "include an uppercase letter and a number or “Password1!” if a symbol is also required.",
            ),
        ),
        setting={"digits": 1},
    ),
    Case(
        key="four_words",
        unit="",
        # 94**8 against 6**20, in whole numbers.
        expected=lambda: 6**20 / 94**8,
        measured=lambda: engine.figures(engine.Setup(kind="all", length=8, words=4)).ratio,
        tolerance=1e-9,
        sources=(
            Source(
                cite=_FAQ,
                url=_FAQ_URL,
                quote="Four words only provide 51.6 bits, about the same as an 8 character password made up of random ASCII characters.",
            ),
        ),
        setting={"kind": "all", "length": 8, "words": 4},
        derived=True,
    ),
    Case(
        key="six_words",
        unit="a",
        # Half of 7776**6 at 21 975.5 million a second.
        expected=lambda: 6**30 / 2 / _SHA256 / (365.25 * 86_400),
        measured=lambda: engine.figures(engine.Setup(words=6, rate=_SHA256)).words.mean_s / engine.YEAR_S,
        tolerance=1e-9,
        sources=(
            Source(
                cite="J. Bonneau, “Deep Dive: EFF's New Wordlists for Random Passphrases” (Electronic Frontier Foundation, 2016)",
                url="https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases",
                quote="It will take an adversary about n^k/2 guesses on average to crack this passphrase.",
            ),
            Source(
                cite="S. Croley, “Hashcat v6.2.6 benchmark on the Nvidia RTX 4090” (2022)",
                url="https://gist.github.com/Chick3nman/32e662a5bb63bc4f51b847bb422222fd",
                quote="Hash-Mode 1400 (SHA2-256) … Speed.#1.........: 21975.5 MH/s",
            ),
        ),
        setting={"words": 6, "rate": _SHA256},
        derived=True,
    ),
)
