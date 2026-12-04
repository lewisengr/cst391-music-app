"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

export default function NavBar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const links = [
    ...(isAdmin ? [{ href: "/new", label: "New Album" }] : []),
    { href: "/about", label: "About" },
  ];

  return (
    <nav className="navbar navbar-expand bg-dark" data-bs-theme="dark" aria-label="Main navigation">
      <div className="container flex-wrap">
        <Link className="navbar-brand" href="/">Music App</Link>
        <div className="navbar-nav align-items-center">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={pathname === href ? "nav-link active" : "nav-link"}
              aria-current={pathname === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
          {status !== "loading" && (session ? (
            <>
              <span className="navbar-text ms-3">
                {session.user?.name ?? session.user?.email} ({session.user?.role})
              </span>
              <Link href="/api/auth/signout" className="nav-link" prefetch={false}>Sign Out</Link>
            </>
          ) : (
            <Link href="/api/auth/signin" className="nav-link" prefetch={false}>Sign In</Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
