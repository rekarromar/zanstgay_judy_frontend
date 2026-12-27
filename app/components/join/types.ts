export interface JoinCohort {
  id: string;
  name: string;
  slug: string;
  // Empty when the group takes the whole program.
  stage: string | null;
  stages: number;
  terms: number;
  months: number | null;
  status: string;
  startsAt: string | null;
  inviteCode?: string;
  autoAccept: boolean;
}
export interface JoinMode {
  mode: "online" | "in_person";
  taken: number;
  capacity: number | null;
  gender: "male" | "female" | null;
  minAge: number | null;
  maxAge: number | null;
  full: boolean;
  problem: { code: string; fields?: string[] } | null;
}
export interface Invite {
  cohort: JoinCohort | null;
  modes: JoinMode[];
  problem: { code: string } | null;
  profile: { gender: boolean; birthDate: boolean } | null;
  request: {
    id: string;
    mode: string;
    status: "pending" | "accepted" | "rejected" | "withdrawn";
    reason: string | null;
    createdAt: string;
  } | null;
  enrolled: boolean;
}
