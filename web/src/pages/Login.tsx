export default function Login({ sessionLost }: { sessionLost: boolean }) {
  return (
    <div className="login-shell">
      <div className="login-card">
        <h1>leck-eier-bot Dashboard</h1>
        <p>Melde dich mit Discord an, um Reaktionsrollen, Geburtstage und Befehle zu verwalten.</p>
        {sessionLost && <p role="alert">Deine Sitzung ist abgelaufen oder du hast keinen Zugriff mehr. Bitte melde dich erneut an.</p>}
        <button className="primary" onClick={() => (window.location.href = "/auth/login")}>
          Mit Discord anmelden
        </button>
      </div>
    </div>
  );
}
