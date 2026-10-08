import type { HTMLAttributes } from "react";
import { WebUtils } from "../webUtils";
import styles from "./radioButtons.module.css";

export type RadioButtonOption<T extends string = string> = {
  value: T;
  label: string;
  disabled?: boolean;
};

export type RadioButtonsProps<T extends string = string> = {
  name: string;
  options: readonly RadioButtonOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "role" | "children">;

export function RadioButtons<T extends string>({
  name,
  options,
  value,
  onChange,
  className,
  ...divProps
}: RadioButtonsProps<T>) {
  return (
    <div
      role="radiogroup"
      className={WebUtils.classes([styles.radiogroup, className])}
      {...divProps}
    >
      {options.map((opt) => {
        const disabled = opt.disabled === true;
        return (
          <label
            key={opt.value}
            className={styles.label}
            data-disabled={disabled ? true : undefined}
          >
            <input
              type="radio"
              className={styles.input}
              name={name}
              value={opt.value}
              checked={value === opt.value}
              disabled={disabled}
              onChange={() => onChange(opt.value)}
            />
            <span>{opt.label}</span>
          </label>
        );
      })}
    </div>
  );
}
