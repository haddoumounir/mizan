import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import Form from "next/form";

export function Search({ action, label, value }: { action: string; label: string; value: string }) {
  return (
    <Form action={action} className="flex max-w-sm gap-2">
      <Input name="q" type="search" aria-label={label} placeholder={label} defaultValue={value} />
      <Button type="submit" variant="outline">
        Search
      </Button>
    </Form>
  );
}
