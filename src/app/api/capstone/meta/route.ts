import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    {
      service: "capstone",
      specVersion: "2",
      studentToken: process.env.SITE_TOKEN,
      domain: "inventory",
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
