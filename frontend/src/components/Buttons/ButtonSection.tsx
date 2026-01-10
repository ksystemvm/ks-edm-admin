import React from "react";
import { Button } from "./Button";
import { useConfig } from "../../core/context/ConfigContext";

export interface ButtonSectionProps {
  buttons: (React.ComponentProps<typeof Button>)[];
}

export const ButtonSection: React.FC<ButtonSectionProps> = ({ buttons }) => {
  const { STYLES } = useConfig();
  const buttonSection = STYLES.load().buttonSection?.element ?? "";
  
  return (
    <div 
      className={buttonSection}
      style={{
        gridTemplateColumns: `repeat(${buttons.length}, minmax(0, 1fr))`
      }}
    >
      {buttons.map((btn, index) => (
        <Button key={btn.id ?? index.toString()} {...btn} />
      ))}
    </div>
  )
}