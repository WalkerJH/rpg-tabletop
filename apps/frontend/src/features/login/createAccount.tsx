import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { Button } from "../../designSystem/button";
import { TextInput } from "../../designSystem/textInput";

export const CreateAccount = () => {
  const submitForm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const formObject = Object.fromEntries(formData.entries()) as Record<
      string,
      string
    >;

    await api.auth.createAccount({
      email: formObject.email,
      username: formObject.username,
      password: formObject.password,
    });
  };

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "2rem",
      }}
    >
      <h1>Create Account</h1>

      <form onSubmit={submitForm}>
        <TextInput name="email" label="Email" type="email" />

        <TextInput name="username" label="Username" />

        <TextInput name="password" label="Password" type="password" />

        <TextInput
          name="confirmPassword"
          label="Confirm Password"
          type="password"
        />

        <Button type="submit">Continue</Button>
      </form>

      <Link to="/auth/login">Log In</Link>
    </div>
  );
};
