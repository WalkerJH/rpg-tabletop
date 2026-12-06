import { Link } from "react-router-dom";
import { api } from "../../api/api";
import { Button } from "../../designSystem/button";
import {
  Form,
  type FormSchema,
  validateFormData,
} from "../../designSystem/form";
import { TextInput } from "../../designSystem/textInput";

const loginFormSchema = {
  email: {
    transform: (value) => value,
    validation: (value) => (value ? null : "Email is required."),
  },
  password: {
    transform: (value) => value,
    validation: (value) => (value ? null : "Password is required."),
  },
} satisfies FormSchema;

export const Login = () => {
  const submitForm = async (formData: FormData) => {
    const validated = validateFormData(formData, loginFormSchema);
    if (!validated.valid) return;
    await api.auth.login({
      email: validated.values.email,
      password: validated.values.password,
    });
  };

  return (
    <Form onSubmit={submitForm}>
      <h1>Log In</h1>

      <TextInput name="email" label="Email" type="email" />

      <TextInput name="password" label="Password" type="password" />

      <Button type="submit">Continue</Button>

      <Link to="/auth/create">Create Account</Link>
    </Form>
  );
};
