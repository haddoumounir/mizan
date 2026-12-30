import type { SubmitEvent } from "react";

/** Reads a form when it is sent. Unlike a form action, it keeps what was typed if that fails. */
export function onSubmit(send: (values: FormData, form: HTMLFormElement) => void) {
  return (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    send(new FormData(form, event.nativeEvent.submitter), form);
  };
}
