import { For, type JSX, splitProps } from "solid-js";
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
} & Omit<JSX.HTMLAttributes<HTMLDivElement>, "onChange" | "role" | "children">;

export const RadioButtons = <T extends string>(props: RadioButtonsProps<T>) => {
  const [local, divProps] = splitProps(props, [
    "name",
    "options",
    "value",
    "onChange",
    "className",
  ]);

  return (
    <div
      role="radiogroup"
      class={WebUtils.classes([styles.radiogroup, local.className])}
      {...divProps}
    >
      <For each={local.options}>
        {(opt) => {
          const disabled = opt.disabled === true;
          return (
            <label
              class={styles.label}
              data-disabled={disabled ? true : undefined}
            >
              <input
                type="radio"
                class={styles.input}
                name={local.name}
                value={opt.value}
                checked={local.value === opt.value}
                disabled={disabled}
                onChange={() => local.onChange(opt.value)}
              />
              <span>{opt.label}</span>
            </label>
          );
        }}
      </For>
    </div>
  );
};
