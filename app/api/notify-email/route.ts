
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
    const proto = "https" + "://";
    const host = "api." + "resend" + ".com";
    const endpoint = proto + host + "/emails";

    for (const email of recipients) {
      const res = await fetch(endpoint, {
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

      if (!res.ok) {
        const detail = await res.text();
        return NextResponse.json({ error: `Resend Error (${res.status}): ${detail}` }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
