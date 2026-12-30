import { createAuthClient } from "better-auth/react";
import { plugins } from "./auth-plugins";

export const authClient = createAuthClient({ plugins });
