// import React from "react";

// type PolymorphicProps<E extends React.ElementType, P> = P & {
//   as?: E;
// } & Omit<React.ComponentProps<E>, keyof P>;

// function createPolymorphicComponent<P, D extends React.ElementType>(
//   defaultElement: D,
//   render: (props: PolymorphicProps<D, P>, ref: React.Ref<any>) => React.ReactElement | null
// ) {
//   return React.forwardRef<any, PolymorphicProps<D, P>>(render);
// }

// type ButtonBaseProps = {
//   variant?: "primary" | "secondary";
// };

// const Button = createPolymorphicComponent<ButtonBaseProps, "button">(
//   "button",
//   ({ as: Component = "button", variant = "primary", className, children, ...props }, ref) => {
//     return (
//       <Component
//         ref={ref}
//         className={`px-4 py-2 rounded ${
//           variant === "primary" ? "bg-blue-500 text-white" : "bg-gray-300 text-black"
//         } ${className ?? ""}`}
//         {...props}
//       >
//         {children}
//       </Component>
//     );
//   }
// );
