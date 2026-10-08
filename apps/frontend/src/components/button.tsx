import type { ButtonHTMLAttributes } from "react";
import { WebUtils } from "../webUtils";
import styles from "./button.module.css";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = ({
  className,
  type = "button",
  ...otherProps
}: ButtonProps) => {
  return (
    <button
      type={type}
      className={WebUtils.classes([styles.button, className])}
      {...otherProps}
    />
  );
};
