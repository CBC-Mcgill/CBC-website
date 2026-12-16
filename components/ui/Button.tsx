import type { ComponentPropsWithoutRef, ElementType } from "react";

const variantClass = {
  primary: "",
  yellow: "btn-yellow",
  muted: "btn-muted",
};

type ButtonProps<T extends ElementType> = {
  /** What it renders as: "a" (default), Link, "button", or "summary" for a disclosure. */
  as?: T;
  /** "primary" (default) is black, "yellow" is for dark and blue backgrounds, "muted" is the second choice beside either. */
  variant?: keyof typeof variantClass;
  /** "small" is for the header and dense rows. */
  size?: "small";
  /** Text only, no icons, and short enough for the set width (--btn-w in globals.css). */
  children: string;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "variant" | "size" | "children">;

/** Every button on the site, /hackathon included. Its look is `.btn` in globals.css. */
export function Button<T extends ElementType = "a">({
  as,
  variant = "primary",
  size,
  className,
  ...props
}: ButtonProps<T>) {
  const Tag: ElementType = as ?? "a";
  const classes = ["btn", variantClass[variant], size === "small" && "btn-sm", className].filter(Boolean).join(" ");
  return <Tag {...props} className={classes} />;
}
