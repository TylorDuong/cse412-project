import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";

// Centered phone-width frame + fixed bottom navigation shared by every screen.
export default function AppShell() {
  return (
    <div className="app-shell">
      <Outlet />
      <BottomNav />
    </div>
  );
}
