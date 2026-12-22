
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "RESEND_API_KEY is not set" }, { status: 500 });
    }

    const { to, subject, text } = await req.json();
    if (!to || !subject || !text) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const recipients = Array.isArray(to) ? to : [to];
    const url = new URL("/emails", ["https:", "", "api.resend.com"].join("/")).toString();

    for (const email of recipients) {
      await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "onboarding@resend.dev",
          to: email,
          subject,
          text,
        }),
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
