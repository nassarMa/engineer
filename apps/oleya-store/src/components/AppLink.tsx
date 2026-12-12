import Link from "next/link";
import type { ComponentProps } from "react";
import { PREVIEW } from "@/lib/preview";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string };

// next/link in the real site; a hash link in the single-page preview.
export function AppLink({ href, ...rest }: Props) {
  if (PREVIEW) return <a href={`#${href}`} {...rest} />;
  return <Link href={href} {...rest} />;
}
