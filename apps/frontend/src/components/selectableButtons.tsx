import { For, type JSX, splitProps } from "solid-js";
import { WebUtils } from "../webUtils";
import { Button } from "./button";
import styles from "./selectableButtons.module.css";

export type SelectableButtonOption<T extends string = string> = {
  value: T;
  label: JSX.Element | string;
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

export const SelectableButtons = <T extends string>(
  props: SelectableButtonsProps<T>,
) => {
  const [local] = splitProps(props, [
    "toolbarLabel",
    "value",
    "onChange",
    "options",
    "className",
  ]);

  return (
    <div
      role="toolbar"
      aria-label={local.toolbarLabel}
      class={WebUtils.classes([styles.fieldset, local.className])}
    >
      <div class={styles.options}>
        <For each={local.options}>
          {(opt) => (
            <Button
              type="button"
              className={styles.option}
              aria-pressed={
                local.value !== undefined && local.value === opt.value
              }
              disabled={opt.disabled}
              onClick={() => {
                local.onChange(opt.value);
              }}
            >
              {opt.label}
            </Button>
          )}
        </For>
      </div>
    </div>
  );
};
