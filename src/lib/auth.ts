import { getServerSession, type NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { redirect } from "next/navigation";
import type { Actor } from "@/lib/types";

// Central authOptions for NextAuth config
export const authOptions: NextAuthOptions = {
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID!,
      clientSecret: process.env.GITHUB_SECRET!,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile && typeof profile.email === "string") {
        token.email = profile.email;
      }
      const admins = (process.env.ADMIN_EMAILS ?? "")
        .split(",")
        .map((email) => email.trim().toLowerCase());
      token.role = admins.includes((token.email ?? "").toLowerCase())
        ? "admin"
        : "user";
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role;
      }
      return session;
    },
  },
};

export function getSession() {
  return getServerSession(authOptions);
}

export async function requirePageUser(callbackUrl: string) {
  const session = await getSession();
  if (!session) {
    redirect(`/api/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }
  return session;
}

export async function requirePageAdmin(callbackUrl: string) {
  const session = await requirePageUser(callbackUrl);
  if (session.user?.role !== "admin") redirect("/");
}

// Who is calling an API route, from the server-side session only (never from
// the request body or query), so a client cannot change its own role.
export async function getActor(): Promise<Actor> {
  const session = await getSession();
  if (!session?.user) return null;
  return {
    userId: null, // filled in once users are stored (Milestone 5, step 8)
    role: session.user.role === "admin" ? "admin" : "user",
  };
}
