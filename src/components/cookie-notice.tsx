import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

const KEY = "nn_cookie_notice";

/** Only essential cookies are used, so this is a notice, not a consent request. */
export function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(!localStorage.getItem(KEY));
    } catch {
      setShow(true);
    }
  }, []);
  if (!show) return null;
  return (
    <section className="cookie card" aria-label="Cookie notice">
      <p>
        We use only the cookies needed to run this site and keep you signed in. No tracking or
        advertising. <Link to="/cookies">Cookie policy</Link>
      </p>
      <button
        type="button"
        className="btn"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {
            /* closes for this visit */
          }
          setShow(false);
        }}
      >
        Got it
      </button>
    </section>
  );
}
