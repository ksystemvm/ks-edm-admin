// packages/ui/src/components/Button.tsx
import React, { type ButtonHTMLAttributes } from 'react';

// Definición de tipos para las props
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'danger';
}

export const Button: React.FC<ButtonProps> = ({ children, variant = 'primary', ...props }) => {
  let baseClasses = "py-2 px-4 rounded font-semibold transition duration-200";
  
  if (variant === 'primary') {
    baseClasses += " bg-blue-600 text-white hover:bg-blue-700";
  } else if (variant === 'secondary') {
    baseClasses += " bg-gray-200 text-gray-800 hover:bg-gray-300";
  } else if (variant === 'danger') {
    baseClasses += " bg-red-600 text-white hover:bg-red-700";
  }

  return (
    <button className={baseClasses} {...props}>
      {children}
    </button>
  );
};