import { type JSX, splitProps } from "solid-js";
import { WebUtils } from "../webUtils";
import styles from "./button.module.css";

type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement> & {
  className?: string;
};

export const Button = (props: ButtonProps) => {
  const [local, otherProps] = splitProps(props, ["class", "className", "type"]);

  return (
    <button
      type={local.type ?? "button"}
      class={WebUtils.classes([styles.button, local.class, local.className])}
      {...otherProps}
    />
  );
};
