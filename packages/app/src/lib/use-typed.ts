"use client";

import { type ChangeEvent, useEffect, useRef, useState } from "react";

/** A text field's value. Keeps what was typed or filled in before the page's scripts were ready. */
export function useTyped() {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current?.value) setValue(ref.current.value);
  }, []);
  const onChange = (event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value);
  return { value, ref, onChange };
}
