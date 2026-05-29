export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { AIRTABLE_PAT, AIRTABLE_BASE_ID, AIRTABLE_TABLE_NAME } = process.env;

  if (!AIRTABLE_PAT || !AIRTABLE_BASE_ID || !AIRTABLE_TABLE_NAME) {
    return res.status(500).json({ error: "Server misconfigured — missing Airtable env vars." });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: "Invalid JSON body." });
  }

  const {
    fullName, email, linkedin, website,
    talkTitle, talkTopic, talkAbstract,
    talkLength, prevTalk, availableDates,
    industry, tools,
  } = body;

  if (!fullName || !email || !talkTitle || !talkTopic || !talkAbstract || !talkLength) {
    return res.status(400).json({ error: "Missing required fields." });
  }

  const fields = {
    "Full Name":            fullName,
    "Email":                email,
    "LinkedIn":             linkedin || "",
    "Website":              website || "",
    "Industry":             industry || "",
    "Claude Tools":         Array.isArray(tools) ? tools.join(", ") : (tools || ""),
    "Talk Title":           talkTitle,
    "Topic":                talkTopic,
    "Abstract":             talkAbstract,
    "Presentation Length":  talkLength,
    "Previous Talk Link":   prevTalk || "",
    "Preferred Dates":      availableDates || "No dates selected",
    "Submitted At":         new Date().toISOString(),
  };

  try {
    const airtableRes = await fetch(
      `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_TABLE_NAME)}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${AIRTABLE_PAT}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fields }),
      }
    );

    if (!airtableRes.ok) {
      const err = await airtableRes.json();
      console.error("Airtable error:", err);
      return res.status(502).json({ error: err.error?.message || "Airtable submission failed." });
    }

    const data = await airtableRes.json();
    return res.status(200).json({ success: true, id: data.id });

  } catch (err) {
    console.error("Proxy error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
}
