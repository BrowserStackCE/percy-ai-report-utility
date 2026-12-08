import { useNavigate } from "react-router";
import { useAuth } from "../../auth/AuthProvider";

/** Top-bar Login / Logout button. Logging out clears the stored credentials and opens the login page. */
export default function AuthButton() {
  const { isAuthenticated, signOut } = useAuth();
  const navigate = useNavigate();
  const label = isAuthenticated ? "Logout" : "Login";

  function onClick() {
    if (isAuthenticated) {
      signOut();
      navigate("/login?signedOut=1");
    } else {
      navigate("/login");
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 items-center rounded-lg border border-line-strong px-3 text-sm font-medium text-ink-700 hover:bg-surface"
    >
      {label}
    </button>
  );
}
