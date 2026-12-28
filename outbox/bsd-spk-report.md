# BSD Sports Pack (SPK) Tracking & Coordinate Probe

- **Probed at:** 2026-12-28T21:24:07.876Z
- **OpenAPI:** 231 total paths, 400 schemas

## Paths by Sport (from `sports.bzzoiro.com/openapi.json`)
| Sport | Paths | Tracking/Coord/PBP Hits | Paths |
|---|---:|---:|---|
| `basketball` | 21 | 21 | `/basketball/api/v2/events/`, `/basketball/api/v2/events/{id}/`, `/basketball/api/v2/events/{id}/box-score/`, `/basketball/api/v2/events/{id}/odds/`, `/basketball/api/v2/events/{id}/pregame/`, `/basketball/api/v2/events/{id}/team-stats/`, `/basketball/api/v2/events/live/`, `/basketball/api/v2/leagues/` |
| `csgo` | 14 | 4 | `/csgo/api/v2/matches/{id}/odds/`, `/csgo/api/v2/matches/{id}/player-stats/`, `/csgo/api/v2/matches/{id}/stats/`, `/csgo/api/v2/teams/{id}/` |
| `darts` | 12 | 12 | `/darts/api/v2/matches/`, `/darts/api/v2/matches/{id}/`, `/darts/api/v2/matches/{id}/h2h/`, `/darts/api/v2/matches/{id}/odds/`, `/darts/api/v2/matches/live/`, `/darts/api/v2/players/`, `/darts/api/v2/players/{id}/`, `/darts/api/v2/predictions/` |
| `football` | 80 | 26 | `/api/v2/bookmakers/`, `/api/v2/broadcasts/`, `/api/v2/events/`, `/api/v2/events/{id}/availability/`, `/api/v2/events/{id}/broadcasts/`, `/api/v2/events/{id}/heatmaps/`, `/api/v2/events/{id}/incidents/`, `/api/v2/events/{id}/stats/` |
| `football_v1` | 39 | 27 | `/api/broadcasts/`, `/api/broadcasts/{id}/`, `/api/events/`, `/api/events/{id}/`, `/api/fixtures/`, `/api/fixtures/{id}/`, `/api/leagues/`, `/api/leagues/{id}/` |
| `hockey` | 12 | 0 | — |
| `horseracing` | 17 | 17 | `/horseracing/api/v2/horses/`, `/horseracing/api/v2/horses/{id}/`, `/horseracing/api/v2/jockeys/`, `/horseracing/api/v2/jockeys/{id}/`, `/horseracing/api/v2/meetings/`, `/horseracing/api/v2/meetings/{id}/`, `/horseracing/api/v2/races/`, `/horseracing/api/v2/races/{id}/` |
| `odds` | 3 | 2 | `/odds/api/events/`, `/odds/api/events/{event_id}/` |
| `padel` | 9 | 0 | — |
| `tennis` | 15 | 4 | `/tennis/api/v2/matches/{id}/`, `/tennis/api/v2/matches/{id}/point-by-point/`, `/tennis/api/v2/matches/{id}/win-probability/`, `/tennis/api/v2/rankings/` |
| `tipsters` | 3 | 2 | `/tipsters/api/tips/`, `/tipsters/api/wom/` |
| `wom` | 6 | 1 | `/wom/api/movers/` |

## Non-Football Path Inventory
### `basketball` (21 paths)
- `GET /basketball/api/v2/events/` — List basketball events (v2)
- `GET /basketball/api/v2/events/{id}/` — Basketball event detail (v2)
- `GET /basketball/api/v2/events/{id}/box-score/` — Box score (per-player stat lines) for an event (v2)
- `GET /basketball/api/v2/events/{id}/odds/` — Per-bookmaker odds for a basketball event (v2)
- `GET /basketball/api/v2/events/{id}/pregame/` — Pre-game bundle: managers, venue, streaks, featured players, standings (v2)
- `GET /basketball/api/v2/events/{id}/team-stats/` — Team-level statistics for an event (v2)
- `GET /basketball/api/v2/events/live/` — Live basketball events (v2)
- `GET /basketball/api/v2/leagues/` — List basketball leagues (v2)
- `GET /basketball/api/v2/leagues/{id}/` — Basketball league detail (v2)
- `GET /basketball/api/v2/managers/` — List basketball head coaches (v2)
- `GET /basketball/api/v2/managers/{id}/` — Manager detail (v2)
- `GET /basketball/api/v2/players/` — List basketball players (v2)
- `GET /basketball/api/v2/players/{id}/` — Basketball player detail with season averages (v2)
- `GET /basketball/api/v2/players/{id}/games/` — Recent box-score lines for a player (v2)
- `GET /basketball/api/v2/predictions/` — List upcoming basketball predictions (v2)
- `GET /basketball/api/v2/predictions/{id}/` — Basketball prediction detail (v2)
- `GET /basketball/api/v2/standings/` — League standings table (v2)
- `GET /basketball/api/v2/teams/` — List basketball teams sorted by ELO (v2)
- `GET /basketball/api/v2/teams/{id}/` — Basketball team detail (v2)
- `GET /basketball/api/v2/venues/` — List basketball arenas (v2)
- `GET /basketball/api/v2/venues/{id}/` — Venue detail (v2)

### `csgo` (14 paths)
- `GET /csgo/api/v2/matches/` — List CS2 matches (v2)
- `GET /csgo/api/v2/matches/{id}/` — CS2 match detail (v2)
- `GET /csgo/api/v2/matches/{id}/odds/` — Per-bookmaker odds for a CS2 match (v2)
- `GET /csgo/api/v2/matches/{id}/player-stats/` — Per-player form for both rosters (v2)
- `GET /csgo/api/v2/matches/{id}/stats/` — Pre-match team form, map pool and head-to-head (v2)
- `GET /csgo/api/v2/matches/live/` — Live CS2 matches (v2)
- `GET /csgo/api/v2/players/` — List CS2 players (v2)
- `GET /csgo/api/v2/players/{id}/` — CS2 player detail (v2)
- `GET /csgo/api/v2/predictions/` — List CS2 predictions (v2)
- `GET /csgo/api/v2/predictions/{id}/` — CS2 prediction detail (v2)
- `GET /csgo/api/v2/teams/` — List CS2 teams (v2)
- `GET /csgo/api/v2/teams/{id}/` — CS2 team detail (v2)
- `GET /csgo/api/v2/tournaments/` — List CS2 tournaments (v2)
- `GET /csgo/api/v2/tournaments/{id}/` — CS2 tournament detail (v2)

### `darts` (12 paths)
- `GET /darts/api/v2/matches/` — List darts matches (v2)
- `GET /darts/api/v2/matches/{id}/` — Darts match detail (v2)
- `GET /darts/api/v2/matches/{id}/h2h/` — Head-to-head between the two players (v2)
- `GET /darts/api/v2/matches/{id}/odds/` — Per-bookmaker odds for a darts match (v2)
- `GET /darts/api/v2/matches/live/` — Live darts matches (v2)
- `GET /darts/api/v2/players/` — List darts players (v2)
- `GET /darts/api/v2/players/{id}/` — Darts player detail (v2)
- `GET /darts/api/v2/predictions/` — List darts predictions (v2)
- `GET /darts/api/v2/predictions/{id}/` — Darts prediction detail (v2)
- `GET /darts/api/v2/rankings/` — List darts rankings (v2)
- `GET /darts/api/v2/tournaments/` — List darts tournaments (v2)
- `GET /darts/api/v2/tournaments/{id}/` — Darts tournament detail (v2)

### `hockey` (12 paths)
- `GET /hockey/api/v2/leagues/` — List hockey leagues (v2)
- `GET /hockey/api/v2/leagues/{id}/` — Hockey league detail (v2)
- `GET /hockey/api/v2/matches/` — List hockey matches (v2)
- `GET /hockey/api/v2/matches/{id}/` — Hockey match detail (v2)
- `GET /hockey/api/v2/matches/{id}/h2h/` — Head-to-head and season form for both teams (v2)
- `GET /hockey/api/v2/matches/{id}/odds/` — Per-bookmaker odds for a hockey match (v2)
- `GET /hockey/api/v2/matches/live/` — Live hockey matches (v2)
- `GET /hockey/api/v2/predictions/` — List hockey predictions (v2)
- `GET /hockey/api/v2/predictions/{id}/` — Hockey prediction detail (v2)
- `GET /hockey/api/v2/standings/` — League table (v2)
- `GET /hockey/api/v2/teams/` — List hockey teams (v2)
- `GET /hockey/api/v2/teams/{id}/` — Hockey team detail (v2)

### `horseracing` (17 paths)
- `GET /horseracing/api/v2/horses/` — List/search horses (v2)
- `GET /horseracing/api/v2/horses/{id}/` — Horse detail (v2)
- `GET /horseracing/api/v2/jockeys/` — List/search jockeys (v2)
- `GET /horseracing/api/v2/jockeys/{id}/` — Jockey detail (v2)
- `GET /horseracing/api/v2/meetings/` — List horse racing meetings (v2)
- `GET /horseracing/api/v2/meetings/{id}/` — Horse racing meeting detail (v2)
- `GET /horseracing/api/v2/races/` — List horse racing races (v2)
- `GET /horseracing/api/v2/races/{id}/` — Horse racing race detail (v2)
- `GET /horseracing/api/v2/races/live/` — Live races (v2)
- `GET /horseracing/api/v2/races/next-to-jump/` — Next-to-jump races (v2)
- `GET /horseracing/api/v2/runners/` — List runners (v2)
- `GET /horseracing/api/v2/runners/{id}/` — Runner detail (v2)
- `GET /horseracing/api/v2/runners/{id}/odds/` — Runner bookmaker odds (v2)
- `GET /horseracing/api/v2/tracks/` — List horse racing tracks (v2)
- `GET /horseracing/api/v2/tracks/{id}/` — Horse racing track detail (v2)
- `GET /horseracing/api/v2/trainers/` — List/search trainers (v2)
- `GET /horseracing/api/v2/trainers/{id}/` — Trainer detail (v2)

### `odds` (3 paths)
- `GET /odds/api/events/` — 
- `GET /odds/api/events/{event_id}/` — 
- `GET /odds/api/sports/` — 

### `padel` (9 paths)
- `GET /padel/api/v2/matches/` — 
- `GET /padel/api/v2/matches/{id}/` — 
- `GET /padel/api/v2/matches/live/` — 
- `GET /padel/api/v2/pairs/` — 
- `GET /padel/api/v2/pairs/{id}/` — 
- `GET /padel/api/v2/players/` — 
- `GET /padel/api/v2/players/{id}/` — 
- `GET /padel/api/v2/tournaments/` — 
- `GET /padel/api/v2/tournaments/{id}/` — 

### `tennis` (15 paths)
- `GET /tennis/api/v2/matches/` — List tennis matches (v2)
- `GET /tennis/api/v2/matches/{id}/` — Tennis match detail (v2)
- `GET /tennis/api/v2/matches/{id}/h2h/` — Head-to-head for a tennis match (v2)
- `GET /tennis/api/v2/matches/{id}/odds/` — Per-bookmaker odds for a tennis match (v2)
- `GET /tennis/api/v2/matches/{id}/point-by-point/` — Point-by-point for a tennis match (v2)
- `GET /tennis/api/v2/matches/{id}/win-probability/` — Live win probability for a tennis match (v2)
- `GET /tennis/api/v2/matches/live/` — Live tennis matches (v2)
- `GET /tennis/api/v2/players/` — List tennis players (v2)
- `GET /tennis/api/v2/players/{id}/` — Tennis player detail (v2)
- `GET /tennis/api/v2/predictions/` — List tennis predictions (v2)
- `GET /tennis/api/v2/predictions/{id}/` — Tennis prediction detail (v2)
- `GET /tennis/api/v2/rankings/` — List tennis rankings (v2)
- `GET /tennis/api/v2/rankings/{id}/` — Tennis ranking entry detail (v2)
- `GET /tennis/api/v2/tournaments/` — List tennis tournaments (v2)
- `GET /tennis/api/v2/tournaments/{id}/` — Tennis tournament detail (v2)

### `tipsters` (3 paths)
- `GET /tipsters/api/slips/` — 
- `POST /tipsters/api/tips/` — 
- `POST /tipsters/api/wom/` — 

### `wom` (6 paths)
- `GET /wom/api/coverage/` — 
- `GET /wom/api/events/` — 
- `GET /wom/api/events/{event_id}/` — 
- `GET /wom/api/events/{event_id}/history/` — 
- `GET /wom/api/markets/` — 
- `GET /wom/api/movers/` — 

## Non-Football Schema Tracking/Coord Property Hits
```json
{
  "BasketballEventDetailV2Schema": [
    {
      "prop": "round_number",
      "type": "integer",
      "desc": ""
    }
  ],
  "BasketballPlayerDetailV2Schema": [
    {
      "prop": "position",
      "type": "string",
      "desc": ""
    }
  ],
  "BasketballStandingsRowV2Schema": [
    {
      "prop": "position",
      "type": "integer",
      "desc": "Rank in the table."
    }
  ],
  "DartsMatchBriefSchema": [
    {
      "prop": "round_name",
      "type": "string",
      "desc": "Round label (e.g. Quarter-final). Null for group-stage formats."
    },
    {
      "prop": "sets_detail",
      "type": "array",
      "desc": "Per-set leg breakdown. Null before any set completes."
    },
    {
      "prop": "best_of_legs",
      "type": "integer",
      "desc": "Best-of-N legs per set. Null when not reported upstream."
    },
    {
      "prop": "best_of_sets",
      "type": "integer",
      "desc": "Best-of-N sets for the match. Null when not reported upstream."
    },
    {
      "prop": "first_to_throw_id",
      "type": "integer",
      "desc": "Internal ID of the player who threw first. Null when not reported upstream."
    }
  ],
  "DartsMatchDetailSchema": [
    {
      "prop": "round_name",
      "type": "string",
      "desc": "Round label (e.g. Quarter-final). Null for group-stage formats."
    },
    {
      "prop": "sets_detail",
      "type": "array",
      "desc": "Per-set leg breakdown. Null before any set completes."
    },
    {
      "prop": "best_of_legs",
      "type": "integer",
      "desc": "Best-of-N legs per set. Null when not reported upstream."
    },
    {
      "prop": "best_of_sets",
      "type": "integer",
      "desc": "Best-of-N sets for the match. Null when not reported upstream."
    },
    {
      "prop": "first_to_throw_id",
      "type": "integer",
      "desc": "Internal ID of the player who threw first. Null when not reported upstream."
    },
    {
      "prop": "player1_legs",
      "type": "integer",
      "desc": "Legs won by player 1 in the current or last set."
    },
    {
      "prop": "player2_legs",
      "type": "integer",
      "desc": "Legs won by player 2 in the current or last set."
    },
    {
      "prop": "stats",
      "type": "any",
      "desc": "Per-player match statistics: 3-dart average, checkout %, 180s, 140+/100+ scores, highest checkout. Null values when not "
    }
  ],
  "DartsMatchH2HV2": [
    {
      "prop": "player1_avg",
      "type": "number",
      "desc": "Player 1 three-dart average across those meetings. Null when none is recorded."
    },
    {
      "prop": "player2_avg",
      "type": "number",
      "desc": "Player 2 three-dart average across those meetings."
    },
    {
      "prop": "recent_matches",
      "type": "array",
      "desc": "Up to ten most recent meetings, newest first: id, date, tournament, round_name, winner (player1/player2/null) and the se"
    }
  ],
  "DartsMatchStatsSchema": [
    {
      "prop": "player1",
      "type": "object",
      "desc": "average, checkout_pct, 180s, 140_plus, 100_plus, highest_checkout for player 1."
    },
    {
      "prop": "player2",
      "type": "object",
      "desc": "average, checkout_pct, 180s, 140_plus, 100_plus, highest_checkout for player 2."
    }
  ],
  "DartsRankingDetailV2Schema": [
    {
      "prop": "date",
      "type": "string",
      "desc": "Date of this ranking snapshot (ISO 8601)."
    },
    {
      "prop": "position",
      "type": "integer",
      "desc": "Rank position (1 = world number 1)."
    },
    {
      "prop": "previous_position",
      "type": "integer",
      "desc": "Rank position at the previous snapshot. Null on a player's first appearance."
    },
    {
      "prop": "prize_money_gbp",
      "type": "number",
      "desc": "Prize money used to calculate this position, in GBP. Null when not available."
    }
  ],
  "DartsSetDetailSchema": [
    {
      "prop": "player1_legs",
      "type": "integer",
      "desc": "Legs won by player 1 in this set."
    },
    {
      "prop": "player2_legs",
      "type": "integer",
      "desc": "Legs won by player 2 in this set."
    }
  ],
  "HockeyMatchBriefSchema": [
    {
      "prop": "round_name",
      "type": "string",
      "desc": "Stage label when the competition gives one — \"Quarterfinals\", \"Final\". Empty string through the regular season, which ha"
    },
    {
      "prop": "round_number",
      "type": "integer",
      "desc": "Matchday number. Until 2026-10-01 this number was being written into `round_name`, so a regular-season game read as `\"ro"
    }
  ],
  "HockeyMatchDetailSchema": [
    {
      "prop": "round_name",
      "type": "string",
      "desc": "Stage label when the competition gives one — \"Quarterfinals\", \"Final\". Empty string through the regular season, which ha"
    },
    {
      "prop": "round_number",
      "type": "integer",
      "desc": "Matchday number. Until 2026-10-01 this number was being written into `round_name`, so a regular-season game read as `\"ro"
    }
  ],
  "HockeyStandingsV2": [
    {
      "prop": "standings",
      "type": "array",
      "desc": "position, team, matches_played, wins, losses, overtime_wins, overtime_losses, points, points_per_game, goals_scored, goa"
    }
  ],
  "HockeyTeamBriefSchema": [
    {
      "prop": "short_name",
      "type": "string",
      "desc": "Abbreviated name used in compact views. Null when not set."
    }
  ],
  "PadelMatchPredictionSchema": [
    {
      "prop": "favourite_pct",
      "type": "integer",
      "desc": "The favourite's win probability, rounded percent."
    }
  ],
  "PadelTournamentSchema": [
    {
      "prop": "start_date",
      "type": "string",
      "desc": "First match of the draw. Derived from the matches: the tournament itself carries no dates upstream. Null when no match i"
    }
  ],
  "RaceBriefV2Schema": [
    {
      "prop": "time_text",
      "type": "string",
      "desc": "Post time as the meeting publishes it, e.g. \"14:30\". Empty when not published."
    },
    {
      "prop": "distance",
      "type": "string",
      "desc": ""
    },
    {
      "prop": "stage_observed_at",
      "type": "string",
      "desc": "When we last READ this race from the card, not when the stage changed. `race_stage` is sampled every ~10 minutes, so it "
    }
  ],
  "RaceDetailV2Schema": [
    {
      "prop": "time_text",
      "type": "string",
      "desc": "Post time as the meeting publishes it, e.g. \"14:30\". Empty when not published."
    },
    {
      "prop": "distance",
      "type": "string",
      "desc": ""
    },
    {
      "prop": "stage_observed_at",
      "type": "string",
      "desc": "When we last READ this race from the card, not when the stage changed. `race_stage` is sampled every ~10 minutes, so it "
    }
  ],
  "TennisMatchWinProbabilityV2": [
    {
      "prop": "available",
      "type": "boolean",
      "desc": "False when the match was never tracked live (doubles, not started, or no live coverage)."
    }
  ],
  "TennisPredictionDetailV2List": [
    {
      "prop": "match",
      "type": "object",
      "desc": "Brief match object (id, tournament, player1, player2, match_date, status, round_name, sets, odds)."
    }
  ],
  "TennisWinProbabilityPointV2": [
    {
      "prop": "at",
      "type": "string",
      "desc": "When this state was first observed (UTC ISO-8601)."
    },
    {
      "prop": "server",
      "type": "string",
      "desc": "\"player1\" or \"player2\" serving; null when not known."
    }
  ]
}
```

## Relay Tennis Live Sample (`/bsd/tennis/*`)
```json
{
  "live": {
    "status": 200,
    "count": 6,
    "topKeys": [
      "0",
      "1",
      "2",
      "3",
      "4",
      "5"
    ],
    "sampleKeys": [
      "aces_per_set",
      "aces_per_set[].p1",
      "aces_per_set[].p2",
      "aces_per_set[].set",
      "away_pair",
      "current_game_p1",
      "current_game_p2",
      "current_point",
      "current_set",
      "double_faults_per_set",
      "double_faults_per_set[].p1",
      "double_faults_per_set[].p2",
      "double_faults_per_set[].set",
      "home_pair",
      "id",
      "is_doubles",
      "is_serving_p1",
      "match_date",
      "odds_player1",
      "odds_player2",
      "p1_aces",
      "p1_break_points_converted_pct",
      "p1_break_points_saved_pct",
      "p1_double_faults",
      "p1_first_serve_pct",
      "p1_first_serve_won_pct",
      "p1_games_won",
      "p1_max_games_in_row",
      "p1_max_points_in_row",
      "p1_receiver_points_won",
      "p1_return_points_won_pct",
      "p1_second_serve_pct",
      "p1_second_serve_won_pct",
      "p1_service_games",
      "p1_service_games_won",
      "p1_service_points_won",
      "p1_tiebreaks_won",
      "p1_total_points_won",
      "p2_aces",
      "p2_break_points_converted_pct",
      "p2_break_points_saved_pct",
      "p2_double_faults",
      "p2_first_serve_pct",
      "p2_first_serve_won_pct",
      "p2_games_won",
      "p2_max_games_in_row",
      "p2_max_points_in_row",
      "p2_receiver_points_won",
      "p2_return_points_won_pct",
      "p2_second_serve_pct",
      "p2_second_serve_won_pct",
      "p2_service_games",
      "p2_service_games_won",
      "p2_service_points_won",
      "p2_tiebreaks_won",
      "p2_total_points_won",
      "player1",
      "player1.country_code",
      "player1.country_name",
      "player1.current_ranking",
      "player1.gender",
      "player1.id",
      "player1.name",
      "player1.short_name",
      "player1_games",
      "player1_sets",
      "player2",
      "player2.country_code",
      "player2.country_name",
      "player2.current_ranking",
      "player2.gender",
      "player2.id",
      "player2.name",
      "player2.short_name",
      "player2_games",
      "player2_sets",
      "point_by_point_available",
      "round_name",
      "sets_detail",
      "sets_detail[].p1"
    ],
    "sample": {
      "id": 65075,
      "tournament": {
        "id": 398,
        "name": "UTR Newport Beach M01",
        "circuit": "ATP",
        "category": "utr",
        "surface": "hard"
      },
      "player1": {
        "id": 6823,
        "name": "Nathaniel Suh",
        "short_name": "N. Suh",
        "country_code": "US",
        "country_name": "USA",
        "gender": "M",
        "current_ranking": null
      },
      "player2": {
        "id": 2281,
        "name": "Pavel Bushuev",
        "short_name": "P. Bushuev",
        "country_code": "",
        "country_name": "",
        "gender": "M",
        "current_ranking": null
      },
      "is_doubles": false,
      "home_pair": null,
      "away_pair": null,
      "match_date": "2026-12-28T19:00:00+00:00",
      "status": "live",
      "round_name": "",
      "player1_sets": 1,
      "player2_sets": 1,
      "sets_detail": [
        {
          "p1": 5,
          "p2": 7
        },
        {
          "p1": 6,
          "p2": 4
        },
        {
          "p1": 1,
          "p2": 1
        }
      ],
      "winner_id": null,
      "odds_player1": 4.333333333333334,
      "odds_player2": 1.2,
      "player1_games": 12,
      "player2_games": 12,
      "current_set": 3,
      "current_game_p1": 1,
      "current_game_p2": 1,
      "current_point": "15-40",
      "is_serving_p1": false,
      "p1_aces": 1,
      "p1_double_faults": 0,
      "p1_first_serve_pct": 77.33333333333333,
      "p1_first_serve_won_pct": 56.896551724137936,
      "p1_second_serve_pct": 100,
      "p1_second_serve_won_pct": 70.58823529411765,
      "p1_break_points_saved_pct": 42.857142857142854,
      "p1_break_points_converted_pct": 36.36363636363637,
      "p1_return_points_won_pct": 39.50617283950617,
      "p1_service_games": 12,
      "p1_service_games_won": 8,
      "p1_games_won": 12,
      "p1_total_points_won": 77,
      "p1_service_points_won": 45,
      "p1_receiver_points_won": 32,
      "p1_tiebreaks_won": 0,
      "p1_max_points_in_row": 6,
      "p1_max_games_in_row": 2,
      "p2_aces": 2,
      "p2_double_faults": 9,
      "p2_first_serve_pct": 49.382716049382715,
      "p2_first_serve_won_pct": 75,
      "p2_second_serve_pct": 78.04878048780488,
      "p2_second_serve_won_pct": 46.34146341463415,
      "p2_break_points_saved_pct": 63.63636363636363,
      "p2_break_points_converted_pct": 57.14285714285714,
      "p2_return_points_won_pct": 40,
      "p2_service_games": 12,
      "p2_service_games_won": 8,
      "p2_games_won": 12,
      "p2_total_points_won": 79,
      "p2_service_points_won": 49,
      "p2_receiver_points_won": 30,
      "p2_tiebreaks_won": 0,
      "p2_max_
```