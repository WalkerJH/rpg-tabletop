import type { ReactNode } from "react";
import { WebUtils } from "../webUtils";
import { Button } from "./button";
import styles from "./selectableButtons.module.css";

export type SelectableButtonOption<T extends string = string> = {
  value: T;
  label: ReactNode;
  disabled?: boolean;
};

export type SelectableButtonsProps<T extends string = string> = {
  /** Accessible label for the group. */
  toolbarLabel: string;
  /** When omitted or no option matches, no button appears pressed. */
  value: T | undefined;
  onChange: (value: T) => void;
  options: readonly SelectableButtonOption<T>[];
  className?: string;
};

export function SelectableButtons<T extends string>({
  toolbarLabel,
  value,
  onChange,
  options,
  className,
}: SelectableButtonsProps<T>) {
  return (
    <div
      role="toolbar"
      aria-label={toolbarLabel}
      className={WebUtils.classes([styles.fieldset, className])}
    >
      <div className={styles.options}>
        {options.map((opt) => (
          <Button
            key={opt.value}
            type="button"
            className={styles.option}
            aria-pressed={value !== undefined && value === opt.value}
            disabled={opt.disabled}
            onClick={() => {
              onChange(opt.value);
            }}
          >
            {opt.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
