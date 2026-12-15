import Image from "next/image";

type MindCheckLogoProps = {
  size?: number;
  showWordmark?: boolean;
  className?: string;
  wordmarkClassName?: string;
};

export function MindCheckLogo({
  size = 32,
  showWordmark = true,
  className = "",
  wordmarkClassName = "text-xl font-bold text-primary dark:text-inverse-primary tracking-tight",
}: MindCheckLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Image
        src="/logo.png"
        alt="MindCheck logo"
        width={size}
        height={size}
        priority
        className="shrink-0 object-contain drop-shadow-sm"
      />
      {showWordmark && <span className={wordmarkClassName}>MindCheck</span>}
    </span>
  );
}
