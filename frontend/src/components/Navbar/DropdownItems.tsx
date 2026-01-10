import React, { type JSX } from "react"
import { Link, type LinkProps } from "react-router-dom"

type CommenProps = {
  label?: string;
  className?: string;
  children?: React.ReactNode;
  containerProps?: React.HTMLAttributes<HTMLDivElement>;
}

export function NavbarDropdownItem(
  props: CommenProps & Omit<LinkProps, "className"> & { className?: string }
): JSX.Element;

export function NavbarDropdownItem<T extends React.ElementType>(
  props: CommenProps &
    { as: T } &
    Omit<React.ComponentPropsWithoutRef<T>, "children" | "className"> & { className?: string }
): JSX.Element;

export function NavbarDropdownItem( props: any ) {
  const { as, label, children, containerProps, className, ...rest } = props;
  const Component = as ?? Link;

  return (
    <div
      {...containerProps}
      className={`px-2 py-1 ${containerProps?.className ?? ""}`}
    >
      {Component === Link ? (
        <Link
          {...rest}
          className={`block px-4 py-2 hover:bg-gray-600 ${className ?? ""}`}
        >
          {children ?? label}
        </Link>
      ) : (
        <Component
          {...rest}
          className={`block px-4 py-2 hover:bg-gray-600 ${className ?? ""}`}
        >
          {children ?? label}
        </Component>
      )}
    </div>
  )
}