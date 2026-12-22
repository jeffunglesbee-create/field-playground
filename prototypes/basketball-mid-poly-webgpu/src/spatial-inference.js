// Event-context court placement for feeds that have no measured x/y.
// This is a visualization heuristic, not a recovered tracking signal.
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

export function inferEventCourtPosition(action, index, game) {
  const text = `${action?.eventType ?? ''} ${action?.eventSubtype ?? ''} ${action?.description ?? ''}`.toLowerCase();
  const team = action?.team?.code;
  const home = team && team === game?.homeCode;
  const away = team && team === game?.awayCode;
  if (!home && !away) return null;

  // Canonical court orientation: home attacks right in the first half and
  // left in the second; away attacks the opposite way. This is a display
  // convention, not a claim about the source broadcast camera orientation.
  const firstHalf = Number(action?.period ?? 1) <= 2;
  const direction = home ? (firstHalf ? 1 : -1) : (firstHalf ? -1 : 1);
  const hoopX = direction > 0 ? 89.8 : 4.2;
  const centerLane = 25;
  const side = /left/.test(text) ? -1 : /right/.test(text) ? 1 : (index % 2 ? 1 : -1);
  let x, z, reason, confidence;

  if (/free throw/.test(text)) {
    x = hoopX - direction * 19; z = centerLane;
    reason = 'free-throw line zone inferred from event text'; confidence = 0.62;
  } else if (/layup|dunk|at the rim|putback|tip-in|hook shot/.test(text)) {
    x = hoopX - direction * 5.5; z = centerLane + side * 3.2;
    reason = 'restricted-area zone inferred from event text'; confidence = 0.58;
  } else if (/three.point|3pt|three pointer|three point/.test(text)) {
    x = hoopX - direction * 23; z = centerLane + side * 15.5;
    reason = 'three-point perimeter zone inferred from event text'; confidence = 0.48;
  } else if (/jump shot|jumper|pull.up|fadeaway|mid.range/.test(text)) {
    x = hoopX - direction * 13; z = centerLane + side * 8;
    reason = 'mid-range zone inferred from event text'; confidence = 0.38;
  } else if (/rebound|block/.test(text)) {
    x = hoopX - direction * 5; z = centerLane + side * 4;
    reason = 'near-rim contest zone inferred from event text'; confidence = 0.42;
  } else if (/turnover|steal|bad pass|lost ball/.test(text)) {
    x = hoopX - direction * 16; z = centerLane + side * 9;
    reason = 'ball-pressure zone inferred from event text'; confidence = 0.28;
  } else if (/period|timeout|substitution|sub out|sub in|end of/.test(text)) {
    return null;
  } else {
    x = 47 + direction * 7; z = centerLane + side * 5;
    reason = 'team-side staging point; event text has no location'; confidence = 0.12;
  }

  return {
    x: clamp(x, 1, 93), z: clamp(z, 2, 48), provenance: 'inferred',
    inferenceReason: reason, confidence,
  };
}
