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
}

const VARIANT_STYLES: Record<string, string> = {
  Primary:
    "bg-burgundy text-white border-[1.5px] border-transparent shadow-[0_8px_18px_-10px_rgba(128,0,32,0.7)] hover:bg-burgundy-hover hover:shadow-[0_12px_24px_-10px_rgba(128,0,32,0.7)] active:bg-burgundy-deep",
  Secondary:
    "bg-white text-burgundy border-burgundy border-[1.5px] hover:bg-burgundy-tint active:bg-burgundy/10",
  Ghost:
    "bg-transparent text-burgundy border-[1.5px] border-transparent hover:bg-burgundy-tint active:bg-burgundy/10",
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
        className={`inline-flex items-center justify-center gap-[8px] px-[26px] py-[12px] rounded-[10px] font-heading font-semibold text-[16px] leading-[24px] transition-[background-color,box-shadow,border-color,transform] duration-200 active:translate-y-px select-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
          fullWidth ? "w-full" : "w-auto"
        } ${variantStyle} ${className}`}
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