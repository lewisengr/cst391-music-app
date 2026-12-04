import { getServerSession, type NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { redirect } from "next/navigation";
import { jsonError } from "@/lib/http";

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

export async function requireUser() {
  const session = await getSession();
  return session ? null : jsonError(401, "Sign in required");
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) return jsonError(401, "Sign in required");
  if (session.user?.role !== "admin") return jsonError(403, "Admins only");
  return null;
}
