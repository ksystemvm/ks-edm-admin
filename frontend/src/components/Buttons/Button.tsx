import React from "react";
import { useConfig } from "../../core/context/ConfigContext";

type TVariant = "default" | "primary" | "secondary" | "primary-outlined" | "secondary-outlined";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant: TVariant;
  classes?: string;
}

export const Button: React.FC<ButtonProps> = ({ variant, classes, children, ...props }) => {
  const { STYLES } = useConfig();
  const button = STYLES.load().button;

  const baseStyle = button?.base?.element ?? "";
  const variants = {
    "default": `${baseStyle}`,
    "primary": `${baseStyle} ${button?.variants?.primary?.element ?? ""}`,
    "secondary": `${baseStyle} ${button?.variants?.secondary?.element ?? ""}`,
    "primary-outlined": `${baseStyle} ${button?.variants?.primaryOutlined?.element ?? ""}`,
    "secondary-outlined": `${baseStyle} ${button?.variants?.secondaryOutlined?.element ?? ""}`
  }

  return (
    <button
      className={`${variants[variant]} ${classes ?? ""}`}
      {...props}
    >
      {children}
    </button>
  )
}

export const ButtonRef = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "default", classes, children, ...props }, ref) => {
    const { STYLES } = useConfig();
    const button = STYLES.load().button;

    const baseStyle = button?.base?.element ?? "";
    const variants = {
      "default": ``,
      "primary": `${baseStyle} ${button?.variants?.primary?.element ?? ""}`,
      "secondary": `${baseStyle} ${button?.variants?.secondary?.element ?? ""}`,
      "primary-outlined": `${baseStyle} ${button?.variants?.primaryOutlined?.element ?? ""}`,
      "secondary-outlined": `${baseStyle} ${button?.variants?.secondaryOutlined?.element ?? ""}`
    }

    return (
      <button
        ref={ref}
        className={`${variants[variant]} ${classes ?? ""}`}
        {...props}
      >
        {children}
      </button>
    )
  }
);

