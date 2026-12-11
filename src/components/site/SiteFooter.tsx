import { Link } from "@tanstack/react-router";
import { TELEGRAM_BOT_URL } from "./SiteHeader";

export function SiteFooter() {
  return (
    <footer className="border-t bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid gap-8 sm:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <span className="grid place-items-center w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs">
              ⚽
            </span>
            QayerdaPolya
          </div>
          <p className="text-sm text-muted-foreground max-w-xs">
            Find sports fields, join pickup games, and meet players across Uzbekistan.
          </p>
        </div>
        <div className="text-sm space-y-2">
          <p className="font-semibold">Explore</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <Link to="/fields" className="hover:text-foreground">
                All fields
              </Link>
            </li>
            <li>
              <Link to="/map" className="hover:text-foreground">
                Map
              </Link>
            </li>
            <li>
              <Link to="/matches" className="hover:text-foreground">
                Find a match
              </Link>
            </li>
            <li>
              <Link to="/suggest" className="hover:text-foreground">
                Suggest a venue
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm space-y-2">
          <p className="font-semibold">Community</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li>
              <a
                href={TELEGRAM_BOT_URL}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground"
              >
                Telegram bot
              </a>
            </li>
            <li>
              <Link to="/admin" className="hover:text-foreground">
                Field owners
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} QayerdaPolya · Made in Uzbekistan 🇺🇿
      </div>
    </footer>
  );
}
