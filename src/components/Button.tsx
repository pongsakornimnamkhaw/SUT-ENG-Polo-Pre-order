import React, { forwardRef } from "react";

export type ButtonVariant =
  | "Primary"
  | "Secondary"
  | "Ghost"
  | "primary"
  | "secondary"
  | "ghost";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Button variant as defined in Figma:
   * - Primary: Background #800020, Text #FFFFFF
   * - Secondary: Background #FFFFFF, Border #800020 (1.5px), Text #800020
   * - Ghost: Background Transparent, Text #800020
   * @default "Primary"
   */
  variant?: ButtonVariant;

  /* Dynamic label text (Figma property: `Label#31:0`) @default "สั่งจองเลย" */
  label?: React.ReactNode;

  /* Dynamic icon displayed / leading position*/
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;

  /**
   * Whether the button should stretch to full container width
   * @default false
   */
  fullWidth?: boolean;

  /**
   * Displays loading state with an animated spinner
   * @default false
   */
  isLoading?: boolean;
  /**txetsize default is md(16px) and lg(18px) */
  textsize?: boolean;
}

/**
 * Normalized variant styles based on Figma design tokens:
 * - Spacing / Padding: px-[28px] py-[14px]
 * - Gap (itemSpacing): gap-[8px]
 * - Radius: rounded-[12px]
 * - Font: font-sans (IBM Plex Sans Thai) font-semibold text-[16px] leading-[26.4px]
 * - Color codes:
 *   - Burgundy: #800020 (rgba(128, 0, 32, 1))
 *   - White: #FFFFFF (rgba(255, 255, 255, 1))
 *   - Transparent: rgba(0, 0, 0, 0)
 */
const VARIANT_STYLES: Record<string, string> = {
  Primary:
    "bg-[#800020] text-[#FFFFFF] border border-transparent hover:bg-[#6e001c] active:bg-[#5a0017]",
  Secondary:
    "bg-[#FFFFFF] text-[#800020] border-[#800020] border-[1.5px] hover:bg-[#800020]/5 active:bg-[#800020]/10",
  Ghost:
    "bg-transparent text-[#800020] border border-transparent hover:bg-[#800020]/5 active:bg-[#800020]/10",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "Primary",
      label = "สั่งจองเลย",
      children,
      leftIcon,
      rightIcon,
      fullWidth = false,
      isLoading = false,
      disabled = false,
      className = "",
      type = "button",
      textsize = false,
      ...props
    },
    ref
  ) => {
    // Normalize variant name to PascalCase ("Primary" | "Secondary" | "Ghost")
    const normalizedVariant =
      variant.charAt(0).toUpperCase() + variant.slice(1).toLowerCase();
    const variantStyle =
      VARIANT_STYLES[normalizedVariant] || VARIANT_STYLES.Primary;

    // Content: allow children or label prop, fallback to Figma default
    const content = children ?? label;

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={`inline-flex items-center justify-center gap-[8px] px-[28px] py-[14px] rounded-[12px] font-sans font-semibold leading-[26.4px] transition-colors duration-200 select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
          fullWidth ? "w-full" : "w-auto"
        } ${variantStyle} ${className} ${textsize ? "text-lg" : "text-[16px]"}`}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin h-[18px] w-[18px] text-current shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          leftIcon && (
            <span className="inline-flex items-center justify-center shrink-0">
              {leftIcon}
            </span>
          )
        )}

        {content && <span>{content}</span>}

        {!isLoading && rightIcon && (
          <span className="inline-flex items-center justify-center shrink-0">
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;