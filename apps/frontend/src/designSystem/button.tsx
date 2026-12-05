import type { ButtonHTMLAttributes } from "react";
import { classes } from "../utils";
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
      className={classes([styles.button, className])}
      {...otherProps}
    />
  );
};
