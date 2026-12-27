"""Writes ``frontend/src/features/experiments/daily-cases.json``: 120 days of the
experiment of the day as the server's rule picks them, which the browser's own
reckoning (``daily.ts``) is held to. After a change to the rule:

    cd backend && uv run python ../scripts/write-daily-cases.py
"""

from __future__ import annotations

import json
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / "backend"))

from staunlabor.domain.daily_pick import catalogue, next_exhibit

START = date(2027, 3, 1)
#: The first exhibits only: a new one then leaves the file as it is.
MEMBERS = 200
DAYS = 120
TARGET = Path(__file__).parents[1] / "frontend/src/features/experiments/daily-cases.json"


def main() -> None:
    log: list[tuple[date, str]] = []
    for n in range(DAYS):
        day = START + timedelta(days=n)
        log.append((day, next_exhibit(catalogue().members[:MEMBERS], log, day)))
    found = {"start": START.isoformat(), "members": MEMBERS, "days": [exhibit for _, exhibit in log]}
    TARGET.write_text(json.dumps(found, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
