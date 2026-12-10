import { useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "./playbook.css";

export function RoleDeck({
  children,
  notes,
  label,
}: {
  children: ReactNode;
  notes: ReactNode;
  label: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  function go(next: number) {
    const element = viewport.current;
    if (element)
      element.scrollTo({
        left: element.clientWidth * next,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }
  return (
    <section
      className="role-deck"
      aria-label={label}
      aria-roledescription="carousel"
    >
      <div className="role-deck-tabs" aria-label="Role information pages">
        <button aria-pressed={page === 0} onClick={() => go(0)}>
          Role card
        </button>
        <button aria-pressed={page === 1} onClick={() => go(1)}>
          Keep in mind
        </button>
      </div>
      <div
        className="role-deck-viewport"
        ref={viewport}
        onScroll={(e) => {
          const el = e.currentTarget;
          setPage(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        <div className="role-deck-page" aria-label="Role card" tabIndex={0}>
          {children}
        </div>
        <div
          className="role-deck-page role-deck-notes"
          aria-label="Keep in mind"
          tabIndex={0}
        >
          {notes}
        </div>
      </div>
      <div className="role-deck-navigation">
        <button
          aria-label="Show role card"
          disabled={page === 0}
          onClick={() => go(0)}
        >
          <ChevronLeft size={16} />
        </button>
        <span>
          {page === 0 ? "Swipe left for notes" : "Swipe right for your card"}{" "}
          <b>{page + 1} / 2</b>
        </span>
        <button
          aria-label="Show keep in mind notes"
          disabled={page === 1}
          onClick={() => go(1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </section>
  );
}
