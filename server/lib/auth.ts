
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "postgresql", // or "mysql", "sqlite"
    }),
    emailAndPassword: {
        enabled: true,
        // Optional: autoSignIn: true
    },
    trustedOrigins: ["http://localhost:5173", "http://localhost:8080"], // Trust frontend origins (Vite + custom)
});
