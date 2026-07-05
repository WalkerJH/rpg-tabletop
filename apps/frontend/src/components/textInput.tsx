import { createUniqueId, type JSX, Show, splitProps } from "solid-js";
import { WebUtils } from "../webUtils";
import styles from "./textInput.module.css";

export type TextInputProps = JSX.InputHTMLAttributes<HTMLInputElement> & {
  className?: string;
  label?: string;
};

export const TextInput = (props: TextInputProps) => {
  const [local, otherProps] = splitProps(props, [
    "label",
    "id",
    "class",
    "className",
  ]);
  const generatedId = createUniqueId();
  const id = () => local.id ?? generatedId;

  return (
    <div class={WebUtils.classes([styles.root, local.class, local.className])}>
      <Show when={local.label}>
        <label class={styles.label} for={id()}>
          {local.label}
        </label>
      </Show>
      <input id={id()} class={styles.input} {...otherProps} />
    </div>
  );
};
