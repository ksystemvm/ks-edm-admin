import React from "react";

export type AlertVariant = 'success' | 'warning' | 'error' | 'info';

export interface AlertProps {
  children: React.ReactNode;
  variant?: AlertVariant;
  onClose?: () => void;
  className?: string;
}

const variantStyles: Record<AlertVariant, string> = {
  success: 'bg-green-100 border-green-400 text-green-700',
  warning: 'bg-yellow-100 border-yellow-400 text-yellow-700',
  error: 'bg-red-100 border-red-400 text-red-700',
  info: 'bg-blue-100 border-blue-400 text-blue-700',
}

export const Alert: React.FC<AlertProps> = ({
  children,
  variant = "info",
  onClose,
  className = ""
}) => {
  const baseStyles = `p-4 rounded-lg border-l-4 font-medium flex justify-between items-center`;
  const allStyles = `${baseStyles} ${variantStyles[variant]} ${className}`;

  return (
    <div className={allStyles} role="alert">
      <div>{children}</div>
      {onclose && (
        <button
          onClick={onClose}
          className={`ml-4 p-1 rounded-full text-${variantStyles[variant].split('-')[1]}-700 hover:bg-${variantStyles[variant].split('-')[1]}-200 focus:outline-none transition-colors duration-150`}
          aria-label="Cerrar Alerta"
        >
          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </button>
      )}
    </div>
  )
}