import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Logo({ href = "/", size = "md", className }: LogoProps) {
  const boxSize = size === "sm" ? 32 : size === "lg" ? 44 : 38;

  const boxClasses =
    size === "sm"
      ? "w-8 h-8 rounded-lg"
      : size === "lg"
        ? "w-11 h-11 rounded-xl"
        : "w-9.5 h-9.5 rounded-xl";

  const textClasses =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span
        className={cn(
          "bg-white border border-[#FDE68A] overflow-hidden flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 shrink-0",
          boxClasses
        )}
      >
        <Image
          src="/images/school-diary-logo.jpg"
          alt="School Diary logo"
          width={boxSize}
          height={boxSize}
          className="w-full h-full object-cover"
          priority
        />
      </span>
      <span
        className={cn(
          "font-bold tracking-tight text-[#1F2937]",
          textClasses
        )}
      >
        School Diary
      </span>
    </Link>
  );
}
