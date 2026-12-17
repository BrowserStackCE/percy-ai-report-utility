import { External } from "./Icons";
import { buttonClass } from "./Button";
import { cn } from "./cn";
import { safeHref } from "../../lib/safeUrl";

/**
 * The one "View on Percy" button. Every page that links to a build uses this component, in the same
 * place (the page header's action slot), so a page never shows more than one.
 */
export function ViewOnPercyButton({ href, className }: { href?: string | null; className?: string }) {
  const safe = safeHref(href);
  if (!safe) return null;
  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonClass("secondary"), "w-full justify-center sm:w-auto sm:justify-start", className)}
    >
      <External size={16} />
      View on Percy
    </a>
  );
}
