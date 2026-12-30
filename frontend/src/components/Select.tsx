import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";

/** Preserve native keyboard, form submission and mobile picker behavior. */
export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className="select-control">
      <select className={className} {...props} />
      <ChevronDown size={16} aria-hidden="true" />
    </span>
  );
}
