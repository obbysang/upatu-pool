import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

/**
 * Shared primitives derived from the Zeus reference tokens (see REDESIGN_PLAN.md).
 * Class strings are copied exactly from the reference/spec; only layout
 * utilities supplied by the caller (e.g. w-full, mt-4) are appended.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'drawerCta';

export function buttonClass(variant: ButtonVariant, extra = ''): string {
  const base: Record<ButtonVariant, string> = {
    primary:
      'inline-block px-6 py-4 text-sm font-medium leading-normal bg-red-400 hover:bg-red-300 text-white rounded transition duration-200',
    secondary:
      'inline-block px-6 py-4 text-sm font-medium leading-normal hover:text-gray-700 rounded border',
    soft:
      'inline-block py-3 px-8 text-sm leading-normal font-medium bg-red-50 hover:bg-red-100 text-red-500 rounded transition duration-200',
    drawerCta:
      'block py-3 text-center text-sm leading-normal bg-red-50 hover:bg-red-100 text-red-300 font-semibold rounded transition duration-200',
  };
  return `${base[variant]} ${extra}`.trim();
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  extraClass?: string;
  children: ReactNode;
}

export function Button({ variant = 'primary', extraClass = '', className = '', children, ...rest }: ButtonProps) {
  return (
    <button className={buttonClass(variant, `${extraClass} ${className}`)} {...rest}>
      {children}
    </button>
  );
}

interface CardProps {
  children: ReactNode;
  className?: string;
}

/** Derived card token: bg-white border rounded p-6, no shadow. */
export function Card({ children, className = '' }: CardProps) {
  return <div className={`bg-white border rounded p-6 ${className}`}>{children}</div>;
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helper?: string;
}

/** Derived input token: border rounded px-4 py-3 text-sm, focus red-400 border. */
export function TextField({ label, helper, id, ...rest }: TextFieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <div>
      <label className="text-sm font-medium" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className="w-full border rounded px-4 py-3 text-sm focus:outline-none focus:border-red-400"
        {...rest}
      />
      {helper && <p className="mt-1 text-sm text-gray-500">{helper}</p>}
    </div>
  );
}
