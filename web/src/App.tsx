import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { api, setUnauthorizedListener } from "./api";
import { setDisplayTimezone } from "./dateFormat";
import type { Me } from "./types";
import Layout from "./components/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import Login from "./pages/Login";
import Overview from "./pages/Overview";
import ReactionRoles from "./pages/ReactionRoles";
import Birthdays from "./pages/Birthdays";
import Commands from "./pages/Commands";
import MemberAudit from "./pages/MemberAudit";
import MemberOverview from "./pages/MemberOverview";
import Events from "./pages/Events";
import EventAttendanceDetail from "./pages/EventAttendanceDetail";
import Settings from "./pages/Settings";
import AuditLog from "./pages/AuditLog";

export default function App() {
  // undefined = still checking; null = logged out; Me = logged in.
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [sessionLost, setSessionLost] = useState(false);
  const location = useLocation();

  useEffect(() => {
    api
      .me()
      .then((m) => {
        setDisplayTimezone(m.timezone);
        setMe(m);
      })
      .catch(() => setMe(null));
  }, []);

  const loggedIn = Boolean(me);
  useEffect(() => {
    if (!loggedIn) return;
    setUnauthorizedListener(() => {
      setSessionLost(true);
      setMe(null);
    });
    return () => setUnauthorizedListener(undefined);
  }, [loggedIn]);

  if (me === undefined) return <div className="loading">Wird geladen…</div>;
  if (me === null) return <Login sessionLost={sessionLost} />;

  return (
    <Layout me={me} onLogout={() => setMe(null)}>
      {/* Keyed on the route so navigating away from a crashed page remounts
          the boundary fresh instead of continuing to show the old fallback. */}
      <ErrorBoundary key={location.pathname}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/reaction-roles" element={<ReactionRoles />} />
          <Route path="/birthdays" element={<Birthdays />} />
          <Route path="/commands" element={<Commands me={me} />} />
          <Route path="/members" element={<MemberAudit me={me} />} />
          <Route path="/members/:userId" element={<MemberOverview />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:eventId" element={<EventAttendanceDetail />} />
          <Route path="/settings" element={<Settings me={me} />} />
          {me.role === "bot-owner" && <Route path="/audit-log" element={<AuditLog />} />}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </Layout>
  );
}
