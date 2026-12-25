"use client";

import Link from "next/link";
import { useActionState } from "react";
import { copy } from "@/lib/copy";
import { changePasswordAction, inviteAction, setPasswordAction, signInAction, type FormState } from "./actions";

const text = copy.admin;
const input = "mt-1.5 block w-full rounded border border-[#8a8ca8] bg-white px-3.5 py-3 text-base";
const button = "min-h-11 cursor-pointer justify-self-start rounded bg-navy px-6 font-bold text-white disabled:opacity-60";

function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...rest } = props;
  return (
    <label className="block text-[15px] font-semibold">
      {label}
      <input required className={input} {...rest} />
    </label>
  );
}

const Message = ({ state }: { state: FormState }) =>
  state.error ? <p role="alert" className="font-semibold text-alert">{state.error}</p> : null;

const newPassword = <Field label={text.newPassword} name="password" type="password" minLength={12} autoComplete="new-password" />;

export function SignInForm() {
  const [state, action, pending] = useActionState(signInAction, {});
  return (
    <form action={action} className="grid gap-4">
      <Field label={copy.quote.email} name="email" type="email" autoComplete="username" />
      <Field label={text.password} name="password" type="password" autoComplete="current-password" />
      <Message state={state} />
      <button disabled={pending} className={button}>{text.signIn}</button>
      <p className="text-[15px] text-muted">{text.forgot}</p>
    </form>
  );
}

export function SetPasswordForm() {
  const [state, action, pending] = useActionState(async (previous: FormState, form: FormData) => {
    form.set("token", window.location.hash.slice(1));
    return setPasswordAction(previous, form);
  }, {});

  if (state.done) {
    return (
      <p role="status">
        {text.passwordSet} <Link href="/admin/sign-in" className="font-semibold underline">{text.signIn}</Link>
      </p>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      {newPassword}
      <Message state={state} />
      <button disabled={pending} className={button}>{text.savePassword}</button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, {});
  return (
    <form action={action} className="grid gap-4">
      <Field label={text.currentPassword} name="current" type="password" autoComplete="current-password" />
      {newPassword}
      <Message state={state} />
      {state.done && <p role="status" className="font-semibold">{text.passwordChanged}</p>}
      <button disabled={pending} className={button}>{text.savePassword}</button>
    </form>
  );
}

/** Creates a link to copy. Also resets a colleague's password. */
export function InviteForm({ email }: { email?: string }) {
  const [state, action, pending] = useActionState(inviteAction, {});
  return (
    <form action={action} className="grid gap-3">
      {email ? (
        <input type="hidden" name="email" value={email} />
      ) : (
        <Field label={text.inviteEmail} name="email" type="email" autoComplete="off" />
      )}
      <Message state={state} />
      <button disabled={pending} className={button}>{email ? text.newLink : text.invite}</button>
      {state.link && (
        <label className="block text-[15px]">
          {text.copyLink}
          <input readOnly value={state.link} onFocus={(event) => event.target.select()} className={input} />
        </label>
      )}
    </form>
  );
}
