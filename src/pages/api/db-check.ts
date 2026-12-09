import type { NextApiRequest, NextApiResponse } from "next";
import { checkConnection } from "@/lib/repositories/healthRepository";

const environment = process.env.NODE_ENV;
// Hide the password so the connection string is safe to display
const dbUrl = (process.env.POSTGRES_URL ?? process.env.DATABASE_URL)?.replace(
  /\/\/([^:/@]+):[^@]*@/,
  "//$1:****@",
);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  try {
    const { now, artist } = await checkConnection();
    res.status(200).json({
      time: now,
      artist: artist,
      message: `Dylan Lewis Database connection successful. Running in ${environment}. DATABASE_URL: ${dbUrl}`,
    });
  } catch (err) {
    res.status(500).json({
      error: "Database connection failed",
      details: (err as Error).message,
      message: `Dylan Lewis Database connection failed. Running in ${environment}. DATABASE_URL: ${dbUrl}`,
    });
  }
}
