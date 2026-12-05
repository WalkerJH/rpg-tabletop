import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { Button } from "../../designSystem/button";
import { TextInput } from "../../designSystem/textInput";

export const Login = () => {
  const submitForm = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const formObject = Object.fromEntries(formData.entries()) as Record<
      string,
      string
    >;

    await api.auth.login({
      email: formObject.email,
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
      <h1>Log In</h1>

      <form onSubmit={submitForm}>
        <TextInput name="email" label="Email" />

        <TextInput name="password" label="Password" type="password" />

        <Button type="submit">Continue</Button>
      </form>

      <Link to="/auth/create">Create Account</Link>
    </div>
  );
};
