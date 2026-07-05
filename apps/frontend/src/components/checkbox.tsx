import { createUniqueId, type JSX, splitProps } from "solid-js";
import { WebUtils } from "../webUtils";
import styles from "./checkbox.module.css";

export type CheckboxProps = Omit<
  JSX.InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  className?: string;
  label: string;
};

export const Checkbox = (props: CheckboxProps) => {
  const [local, otherProps] = splitProps(props, [
    "label",
    "id",
    "class",
    "className",
  ]);
  const generatedId = createUniqueId();
  const id = () => local.id ?? generatedId;

  return (
    <label
      class={WebUtils.classes([styles.label, local.class, local.className])}
    >
      <input id={id()} type="checkbox" class={styles.input} {...otherProps} />
      <span>{local.label}</span>
    </label>
  );
};
