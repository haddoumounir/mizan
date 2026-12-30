import { Field, FieldLabel } from "@workspace/ui/components/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@workspace/ui/components/input-otp";

const digits = [0, 1, 2, 3, 4, 5];

export function CodeField({ label }: { label: string }) {
  return (
    <Field>
      <FieldLabel htmlFor="code">{label}</FieldLabel>
      <InputOTP id="code" name="code" maxLength={digits.length} required autoFocus>
        <InputOTPGroup>
          {digits.map((index) => (
            <InputOTPSlot key={index} index={index} />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </Field>
  );
}
