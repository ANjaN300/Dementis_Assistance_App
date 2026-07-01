// tabs/session.ts
export interface SessionType {
  userId: number | null;
  role: string | null;
  patientId: number | null;
  username: string | null; // must exist
}

const session: SessionType = {
  userId: null,
  role: null,
  patientId: null,
  username: null,
};

export default session;