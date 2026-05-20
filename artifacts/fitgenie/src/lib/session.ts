export function getSessionId(): string {
  let sessionId = localStorage.getItem("fitgenie_session_id");
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    localStorage.setItem("fitgenie_session_id", sessionId);
  }
  return sessionId;
}

export function saveWorkoutInput(input: any) {
  localStorage.setItem("fitgenie_workout_input", JSON.stringify(input));
}

export function getWorkoutInput(): any | null {
  const data = localStorage.getItem("fitgenie_workout_input");
  if (data) {
    try {
      return JSON.parse(data);
    } catch (e) {
      return null;
    }
  }
  return null;
}
