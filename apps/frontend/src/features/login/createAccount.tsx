import { Link } from "react-router-dom";
import { api } from "../../api/api";
import { Button } from "../../designSystem/button";
import {
  Form,
  type FormSchema,
  validateFormData,
} from "../../designSystem/form";
import { TextInput } from "../../designSystem/textInput";

const createAccountFormSchema = {
  email: {
    transform: (value) => value,
    validation: (value) => (value ? null : "Email is required."),
  },
  username: {
    transform: (value) => value,
    validation: (value) => (value ? null : "Username is required."),
  },
  password: {
    transform: (value) => value,
    validation: (value) =>
      value.length < 10 ? "Password is too short." : null,
  },
  confirmPassword: {
    transform: (value) => value,
    validation: (value, formData) =>
      value !== formData.get("password") ? "Passwords do not match." : null,
  },
} satisfies FormSchema;

export const CreateAccount = () => {
  const submitForm = async (formData: FormData) => {
    const validated = validateFormData(formData, createAccountFormSchema);
    if (!validated.valid) return;
    await api.auth.create({
      email: validated.values.email,
      username: validated.values.username,
      password: validated.values.password,
    });
  };

  return (
    <Form onSubmit={submitForm}>
      <h1>Create Account</h1>

      <TextInput name="email" label="Email" type="email" />

      <TextInput name="username" label="Username" />

      <TextInput name="password" label="Password" type="password" />

      <TextInput
        name="confirmPassword"
        label="Confirm Password"
        type="password"
      />

      <Button type="submit">Continue</Button>

      <Link to="/auth/login">Log In</Link>
    </Form>
  );
};
