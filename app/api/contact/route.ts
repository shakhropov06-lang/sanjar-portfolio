import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { name, email, message } = await req.json();

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Barcha maydonlar to'ldirilishi shart" }, { status: 400 });
    }

    // Telegram Bot orqali xabar yuborish
    const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
    const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

    if (BOT_TOKEN && CHAT_ID) {
      const text = `
🔔 *Portfolio — yangi xabar!*

👤 *Ism:* ${name}
📧 *Email:* ${email}

💬 *Xabar:*
${message}

⏰ ${new Date().toLocaleString("uz-UZ", { timeZone: "Asia/Tashkent" })}
      `.trim();

      const telegramRes = await fetch(
        `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: CHAT_ID,
            text,
            parse_mode: "Markdown",
          }),
        }
      );

      if (!telegramRes.ok) {
        console.error("Telegram xato:", await telegramRes.text());
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Contact API xato:", err);
    return NextResponse.json({ error: "Server xatosi" }, { status: 500 });
  }
}
