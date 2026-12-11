import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Map, LayoutGrid, Users, Send } from "lucide-react";

const TELEGRAM_BOT_URL = "https://t.me/blazcourtsbot";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-white/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 font-bold tracking-tight text-lg shrink-0">
          <span className="grid place-items-center w-8 h-8 rounded-lg bg-emerald-600 text-white text-sm">
            ⚽
          </span>
          <span className="hidden xs:inline sm:inline">QayerdaPolya</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link to="/fields">
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Fields</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link to="/map">
              <Map className="w-4 h-4" />
              <span className="hidden sm:inline">Map</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="gap-1.5">
            <Link to="/matches">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Matches</span>
            </Link>
          </Button>
          <Button asChild size="sm" className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 ml-1">
            <a href={TELEGRAM_BOT_URL} target="_blank" rel="noreferrer">
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Open bot</span>
              <span className="sm:hidden">Bot</span>
            </a>
          </Button>
        </nav>
      </div>
    </header>
  );
}

export { TELEGRAM_BOT_URL };
