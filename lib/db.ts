import "@/lib/env";
import dns from "node:dns";
import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("Please define the MONGODB_URI environment variable");
}

// mongodb+srv:// URIs need a DNS SRV lookup before connecting. Some ISP/router
// DNS servers refuse SRV queries, which fails every request with
// "querySrv ECONNREFUSED _mongodb._tcp.<cluster>.mongodb.net". When
// MONGODB_DNS_SERVERS is set (e.g. "8.8.8.8,1.1.1.1"), Node uses those DNS
// servers instead. It must run before mongoose.connect().
const dnsServers = (process.env.MONGODB_DNS_SERVERS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
if (dnsServers.length) {
  try {
    dns.setServers(dnsServers);
  } catch (e) {
    console.error("[db] Invalid MONGODB_DNS_SERVERS, using system DNS:", e);
  }
}
dns.setDefaultResultOrder?.("ipv4first");

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      // Fail in 10s with a clear error instead of hanging for 30s per request
      serverSelectionTimeoutMS: 10000,
    };

    cached.promise = mongoose.connect(MONGODB_URI!, opts);
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}
