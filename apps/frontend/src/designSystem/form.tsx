import type { FormEvent, FormHTMLAttributes } from "react";
import { classes } from "../utils";
import styles from "./form.module.css";

export type FormProps = {
  onSubmit: (formData: FormData) => void;
} & Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit">;

/**
 * Form wrapper. Assumes the form submission data matches the provided generic type.
 */
export const Form = ({ className, onSubmit, ...otherProps }: FormProps) => {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    onSubmit(formData);
  };

  return (
    <form
      className={classes([styles.form, className])}
      onSubmit={handleSubmit}
      {...otherProps}
    />
  );
};

type FormSchemaValue = string | number | Array<unknown> | object | null;

export type FormSchema = Record<
  string,
  {
    transform: (value: string) => FormSchemaValue;
    validation?: (value: string, formData: FormData) => string | null;
  }
>;

export type FormValues<T extends FormSchema> = {
  [K in keyof T]: ReturnType<T[K]["transform"]>;
};
export type FormErrors<T extends FormSchema> = Partial<Record<keyof T, string>>;

export type ValidationResult<T extends FormSchema> =
  | { valid: true; values: FormValues<T> }
  | { valid: false; errors: FormErrors<T>; values: Partial<FormValues<T>> };

export const validateFormData = <T extends FormSchema>(
  formData: FormData,
  schema: T,
): ValidationResult<T> => {
  const errors: FormErrors<T> = {};
  const values: Partial<FormValues<T>> = {};

  for (const key of Object.keys(schema) as Array<keyof T>) {
    const { transform, validation } = schema[key];
    const entry = formData.get(String(key));
    const value = typeof entry === "string" ? entry : "";

    try {
      const error = validation?.(value, formData);
      if (typeof error === "string") {
        errors[key] = error;
      }
      values[key] = transform(value) as FormValues<T>[typeof key];
    } catch {
      errors[key] = "An error occurred while processing the input.";
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, values };
  }

  return { valid: true, values: values as FormValues<T> };
};
