"use client";

type SmoothScrollButtonProps = {
  targetId: string;
  children: React.ReactNode;
  className?: string;
};

export function SmoothScrollButton({
  targetId,
  children,
  className = "",
}: SmoothScrollButtonProps) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(targetId);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.remove("section-highlight");
    void el.offsetWidth;
    el.classList.add("section-highlight");
    window.history.replaceState(null, "", `#${targetId}`);
  };

  return (
    <a href={`#${targetId}`} onClick={handleClick} className={className}>
      {children}
    </a>
  );
}
