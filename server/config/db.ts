import mongoose from "mongoose";
import dotenv from "dotenv";
import dns from "node:dns";

dotenv.config();

/**
 * Connect to MongoDB Atlas.
 * In production, a failed connection throws an error
 * so the server does not start without its database.
 */
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGODB_URI;

  // Require an explicitly configured database in production.
  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Configure it in your environment variables.",
    );
  }

  mongoose.set("strictQuery", true);

  // Register connection lifecycle listeners once.
  mongoose.connection.on("connected", () => {
    console.log("[Database] Connected to MongoDB.");
  });

  mongoose.connection.on("error", (error) => {
    console.error("[Database] MongoDB connection error:", error.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[Database] MongoDB disconnected.");
  });

  try {
    console.log("[Database] Connecting to MongoDB Atlas...");

    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
      });
    } catch (firstErr: unknown) {
      const firstMsg = firstErr instanceof Error ? firstErr.message : String(firstErr);
      if (firstMsg.includes("querySrv") || firstMsg.includes("ESERVFAIL") || firstMsg.includes("EREFUSED")) {
        console.warn("[Database] SRV DNS lookup failed with system DNS; retrying with 8.8.8.8 / 1.1.1.1...");
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(uri, {
          serverSelectionTimeoutMS: 10000,
        });
      } else {
        throw firstErr;
      }
    }

    console.log("[Database] Successfully connected to MongoDB Atlas.");
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);

    console.error("[Database] Connection failed:", message);

    if (process.env.NODE_ENV === "production") {
      throw error;
    }
    console.warn("[Database] Continuing in development offline/in-memory fallback mode.");
  }
}

/**
 * Mongoose readyState:
 * 0 = disconnected
 * 1 = connected
 * 2 = connecting
 * 3 = disconnecting
 */
export function isDBConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
