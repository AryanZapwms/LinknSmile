// Runs the UAE storefront locally on port 3005, next to India on 3004.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import dotenv from "dotenv";

const uae = dotenv.parse(readFileSync(".env.ae"));
delete uae.NODE_ENV; // "production" would break next dev

const env = {
  ...process.env,
  ...uae,
  NEXTAUTH_URL: "http://ae.localhost:3005",
  NEXT_PUBLIC_SITE_URL: "http://ae.localhost:3005",
  NEXT_PUBLIC_OTHER_COUNTRY_SITE_URL: "http://localhost:3004",
  NEXT_PUBLIC_DEFAULT_COUNTRY: "United Arab Emirates",
  NEXT_PUBLIC_CURRENCY_CODE: "AED",
  NEXT_PUBLIC_LOCALE: "en-AE",
  NEXT_PUBLIC_SECONDARY_LOCALE: "ar",
  NEXT_PUBLIC_PAYMENT_GATEWAY: "tap",
  NEXT_PUBLIC_IMAGE_HOSTNAMES: "ae.linknsmile.com",
  // Keep India's payment keys out of the UAE copy
  RAZORPAY_KEY_ID: "",
  RAZORPAY_KEY_SECRET: "",
  RAZORPAY_WEBHOOK_SECRET: "",
  NEXT_PUBLIC_RAZORPAY_KEY_ID: "",
  // Separate build folder from India
  NEXT_DIST_DIR: ".next-ae",
};

const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
spawn(process.execPath, [nextBin, "dev", "--port", "3005"], { stdio: "inherit", env })
  .on("exit", (code) => process.exit(code ?? 0));
