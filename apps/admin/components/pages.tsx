import { sitePageSize } from "@workspace/contracts";
import { buttonVariants } from "@workspace/ui/components/button";
import Link from "next/link";

/** Links to the pages before and after this one. */
export function Pages({
  path,
  search,
  page,
  total,
}: {
  path: string;
  search: string;
  page: number;
  total: number;
}) {
  const link = (to: number) => `${path}?${new URLSearchParams({ q: search, page: String(to) })}`;
  return (
    <div className="flex gap-2">
      {page > 1 && (
        <Link className={buttonVariants({ variant: "outline" })} href={link(page - 1)}>
          Newer
        </Link>
      )}
      {page * sitePageSize < total && (
        <Link className={buttonVariants({ variant: "outline" })} href={link(page + 1)}>
          Older
        </Link>
      )}
    </div>
  );
}
