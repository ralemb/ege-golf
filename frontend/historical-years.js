// Original historical annual summaries. Counts derived from listed events and old weights; no fabricated match rows.
// Missing values are null. Historical annual totals may include travel events.
const HISTORICAL_YEARS = [
  {
    "season": "2022",
    "players": [
      {
        "name": "Claus",
        "rounds": 16,
        "wins": 8.5,
        "birdiePoints": 3,
        "birdies": 3,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 4,
        "nearestLongest": null
      },
      {
        "name": "Ralf",
        "rounds": 11,
        "wins": 3.5,
        "birdiePoints": 2,
        "birdies": 2,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 1,
        "nearestLongest": null
      },
      {
        "name": "Ramon",
        "rounds": 24,
        "wins": 13,
        "birdiePoints": 8,
        "birdies": 8,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 3,
        "nearestLongest": null
      }
    ],
    "birdieLeaders": [
      "Ramon"
    ],
    "penaltyLabel": "Ladies",
    "sourcePage": 6,
    "source": "Dreiball.pdf",
    "rule": "Birdie 1, Eagle 3, Hole-in-One 100; Originalwertung",
    "eventCountsDerived": true
  },
  {
    "season": "2023",
    "players": [
      {
        "name": "Claus",
        "rounds": 15,
        "wins": 3,
        "birdiePoints": 2,
        "birdies": 2,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 9,
        "nearestLongest": null
      },
      {
        "name": "Ralf",
        "rounds": 9,
        "wins": 3.5,
        "birdiePoints": 5,
        "birdies": 5,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 1,
        "nearestLongest": null
      },
      {
        "name": "Ramon",
        "rounds": 16,
        "wins": 12,
        "birdiePoints": 102,
        "birdies": 2,
        "eagles": 0,
        "holeInOne": 1,
        "penalties": 1,
        "nearestLongest": null
      }
    ],
    "birdieLeaders": [
      "Ramon"
    ],
    "penaltyLabel": "Ladies",
    "sourcePage": 4,
    "source": "Dreiball.pdf",
    "rule": "Birdie 1, Eagle 3, Hole-in-One 100; Originalwertung",
    "eventCountsDerived": true
  },
  {
    "season": "2024",
    "players": [
      {
        "name": "Claus",
        "rounds": 8,
        "wins": 2.5,
        "birdiePoints": 1,
        "birdies": 1,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 2,
        "nearestLongest": null
      },
      {
        "name": "Ralf",
        "rounds": 5,
        "wins": 3,
        "birdiePoints": 2,
        "birdies": 2,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 2,
        "nearestLongest": null
      },
      {
        "name": "Ramon",
        "rounds": 9,
        "wins": 3.5,
        "birdiePoints": 4,
        "birdies": 4,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 1,
        "nearestLongest": null
      }
    ],
    "birdieLeaders": [
      "Ramon"
    ],
    "penaltyLabel": "Ladies",
    "sourcePage": 3,
    "source": "Dreiball.pdf",
    "rule": "Birdie 1, Eagle 3, Hole-in-One 100; Originalwertung",
    "eventCountsDerived": true
  },
  {
    "season": "2025",
    "players": [
      {
        "name": "Claus",
        "rounds": 14,
        "wins": 4,
        "birdiePoints": 3,
        "birdies": 3,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 4,
        "nearestLongest": null
      },
      {
        "name": "Ralf",
        "rounds": 8,
        "wins": 3,
        "birdiePoints": 2,
        "birdies": 2,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 0,
        "nearestLongest": null
      },
      {
        "name": "Marc",
        "rounds": 11,
        "wins": 3,
        "birdiePoints": 8,
        "birdies": 5,
        "eagles": 1,
        "holeInOne": 0,
        "penalties": 4,
        "nearestLongest": null
      },
      {
        "name": "Ramon",
        "rounds": 18,
        "wins": 10,
        "birdiePoints": 8,
        "birdies": 8,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 0,
        "nearestLongest": null
      }
    ],
    "birdieLeaders": [
      "Marc",
      "Ramon"
    ],
    "penaltyLabel": "Ladies",
    "sourcePage": 2,
    "source": "Dreiball.pdf",
    "rule": "Birdie 1, Eagle 3, Hole-in-One 100; Originalwertung",
    "eventCountsDerived": true
  },
  {
    "season": "2026",
    "players": [
      {
        "name": "Claus",
        "rounds": 15,
        "wins": 8,
        "birdiePoints": 1,
        "birdies": 1,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 13,
        "nearestLongest": 2
      },
      {
        "name": "Ralf",
        "rounds": 10,
        "wins": 4.5,
        "birdiePoints": 3,
        "birdies": 3,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 10,
        "nearestLongest": 1
      },
      {
        "name": "Marc",
        "rounds": 8,
        "wins": 2.5,
        "birdiePoints": 1,
        "birdies": 1,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 3,
        "nearestLongest": null
      },
      {
        "name": "Ramon",
        "rounds": 13,
        "wins": 2,
        "birdiePoints": 3,
        "birdies": 3,
        "eagles": 0,
        "holeInOne": 0,
        "penalties": 4,
        "nearestLongest": 1
      }
    ],
    "birdieLeaders": [
      "Ralf",
      "Ramon"
    ],
    "penaltyLabel": "Strafpunkte",
    "sourcePage": 1,
    "source": "Dreiball.pdf",
    "rule": "Birdie 1, Eagle 3, Hole-in-One 100; Originalwertung",
    "eventCountsDerived": true
  }
];
