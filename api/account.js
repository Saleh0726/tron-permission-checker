// Server-side, read-only TRON account lookup. Keep TRONGRID_API_KEY in Vercel env vars.
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const address = typeof req.body?.address === "string" ? req.body.address.trim() : "";
  if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(address)) {
    return res.status(400).json({ error: "عنوان TRON غير صالح." });
  }

  const apiKey = process.env.TRONGRID_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "لم يتم إعداد TRONGRID_API_KEY في متغيرات بيئة Vercel. أضف المفتاح ثم أعد النشر."
    });
  }

  try {
    const upstream = await fetch("https://api.trongrid.io/wallet/getaccount", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "TRON-PRO-API-KEY": apiKey
      },
      body: JSON.stringify({ address, visible: true })
    });

    const body = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const message = upstream.status === 429
        ? "TronGrid ما زال يقيّد الطلبات (429). انتظر قليلًا ثم أعد المحاولة."
        : "فشل مزود TRON في قراءة الحساب (HTTP " + upstream.status + ").";
      return res.status(upstream.status === 429 ? 429 : 502).json({ error: message });
    }

    return res.status(200).json({ account: body });
  } catch (error) {
    return res.status(502).json({ error: "تعذر الاتصال بمزود TRON. أعد المحاولة لاحقًا." });
  }
};
