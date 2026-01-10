import React from "react"
import { useConfig } from "../../core/context/ConfigContext"
import { Button, type ButtonProps } from "../Buttons/Button";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label?: string;
  error?: string | null;
  helperText?: string;
  rightButton?: ButtonProps;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({label, error, helperText, rightButton, ...props}, ref) => {
    const { STYLES } = useConfig();

    const input = STYLES.load().input;
    
    return (
      <>
        <div className={`${input?.container ?? ""}`}>
          {label && (
            <div className={`${input?.label?.content ?? ""}`}>
              <label htmlFor={props.id} className={`${input?.label?.element ?? ""}`}>
                {label}
              </label>
            </div>
          )}
          <div className={`${input?.input?.base?.content ?? ""} ${input?.input?.input?.content ?? ""}`}>
            <input 
              ref={ref}
              className={`${input?.input?.base?.element ?? ""} ${input?.input?.input?.element ?? ""}`}
              {...props}
            />
            {rightButton && (
              <Button
                className={`${input?.input?.rightButton?.element}`}
                {...rightButton}
              >
                {rightButton.children}
              </Button>
            )}
          </div>
          {error && (
            <div className={input?.error?.content ?? ""}>
              <b className={input?.error?.element ?? ""}>
                {error}
              </b>
            </div>
          )}
          {helperText && (
            <div className={input?.helperText?.content ?? ""}>
              <b className={input?.helperText?.element ?? ""}>
                {helperText}
              </b>
            </div>
          )}
        </div>    
      </>
    )
  }
) 

/**
export const InputLabeled: React.FC<InputLabeledProps> = (props) => {
  const { STYLES } = useConfig();

  const input = STYLES.load().inputLabeled;
  
  return (
    <>
      <div className={`${input?.container ?? ""}`}>
        <div className={`${input?.label?.content ?? ""}`}>
          <label htmlFor={props.id} className={`${input?.label?.element ?? ""}`}>
            {props.label}
          </label>
        </div>
        {props.rightButton ? 
          (
            <div className={`${input?.inputRightButton?.input?.content ?? ""}`}>
              <input 
                className={`${input?.inputRightButton?.input?.element ?? ""}`}
                {...props}
              />
              {props.rightButton}
            </div>
          ) : (
            <div className={`${input?.input?.content ?? ""}`}>
              <input 
                className={`${input?.input?.element ?? ""}`}
                {...props}
              />
            </div>
          )
        }
        {props.error && (
          <div className={input?.error?.content ?? ""}>
            <b className={input?.error?.element ?? ""}>
              {props.error}
            </b>
          </div>
        )}
        {props.helpertext && (
          <div className={input?.helperText?.content ?? ""}>
            <b className={input?.helperText?.element ?? ""}>
              {props.helpertext}
            </b>
          </div>
        )}
      </div>    
    </>
  )
}


 * 
 * 
 */