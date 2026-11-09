import { type InputHTMLAttributes, useId } from "react";
import { WebUtils } from "../webUtils";
import styles from "./checkbox.module.css";

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  label: string;
};

export const Checkbox = ({
  label,
  id,
  className,
  ...otherProps
}: CheckboxProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <label className={WebUtils.classes([styles.label, className])}>
      <input
        id={inputId}
        type="checkbox"
        className={styles.input}
        {...otherProps}
      />
      <span>{label}</span>
    </label>
  );
};
