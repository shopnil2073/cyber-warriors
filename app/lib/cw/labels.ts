export const FORMATS = [
  { id: "solo", label: "Solo" },
  { id: "2man", label: "2-Man" },
  { id: "4man", label: "4-Man" },
  { id: "6man", label: "6-Man" },
  { id: "bid", label: "Bid" },
];

export const formatLabel = (id?: string | null) => FORMATS.find((f) => f.id === id)?.label ?? id ?? "";

export const STRUCTURE_LABEL: Record<string, string> = {
  single_rr: "Single Round Robin",
  double_rr: "Double Round Robin",
  knockout: "Knockout",
  groups_knockout: "Groups + Knockout",
};

export const METHOD_LABEL: Record<string, string> = {
  match_wins: "Match Wins",
  aggregate_goal_difference: "Aggregate Goal Difference",
};

export const DECIDED_BY_LABEL: Record<string, string> = {
  match_wins: "Match wins",
  aggregate: "Aggregate goals",
  deciding_match: "Deciding match",
  admin_decision: "Admin decision",
};

export const TIE_STATUS_LABEL: Record<string, string> = {
  waiting_for_entries: "Waiting for players",
  in_progress: "In progress",
  awaiting_deciding_match: "Deciding match pending",
  completed: "Completed",
};

export const TOURNAMENT_STATUS: Record<string, { label: string; tone: "gold" | "live" | "win" | "muted" }> = {
  open: { label: "Registration open", tone: "gold" },
  live: { label: "Live", tone: "live" },
  completed: { label: "Completed", tone: "win" },
};