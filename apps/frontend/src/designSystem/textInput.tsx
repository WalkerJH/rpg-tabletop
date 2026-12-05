import { type InputHTMLAttributes, useId } from "react";
import { classes } from "../utils";
import styles from "./textInput.module.css";

export type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
};

export const TextInput = ({
  label,
  id,
  className,
  ...otherProps
}: TextInputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={classes([styles.root, className])}>
      {label && (
        <label className={styles.label} htmlFor={inputId}>
          {label}
        </label>
      )}
      <input id={inputId} className={styles.input} {...otherProps} />
    </div>
  );
};
