"use client";
import { useContext, type ComponentProps } from "react";
import Link from "next/link";
import { ContentAccess } from "./ContentCategories";

/** Navigation mirrors the server's administrator-only integration permissions. */
export default function AdministrationLink(
  props: Omit<ComponentProps<typeof Link>, "href">,
) {
  const role = useContext(ContentAccess);
  return role === "admin" ? (
    <Link {...props} href="/gestor/sincronizacoes/" />
  ) : null;
}
