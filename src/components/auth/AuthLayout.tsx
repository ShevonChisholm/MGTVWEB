import ScreenTransition from "@/components/shared/ScreenTransition";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { Link, Outlet, useLocation } from "react-router";
import "./sign-in.css";
export function AuthLayout() {
  const { pathname } = useLocation();
  return (
    <main className="entry-shell" aria-label="MGTV account">
      <div className="entry-mark">
        <Link to="/" aria-label="Browse MGTV">
          <BrandLogo />
        </Link>
      </div>
      <aside className="entry-image" aria-label="Featured series">
        <img alt="" src="/brand/island-sessions.webp?v=c4d78951" fetchPriority="high" />
        <div className="entry-caption">
          <span>On MGTV</span>
          <strong>Island Sessions</strong>
        </div>
      </aside>
      <div className="entry-side">
        <ScreenTransition screenKey={pathname}>
          <Outlet />
        </ScreenTransition>
        <footer>
          <span>© {new Date().getFullYear()} Mining Gold TV</span>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </footer>
      </div>
    </main>
  );
}
