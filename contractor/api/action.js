// FerrumLine action endpoint.
// Receives the counted-action records from the tracking snippet on the site
// (sample views, phone and email clicks, pricing views) and form requests
// (trial requests from the signup form, reactivation requests from the
// /reactivation/ form). Each record is written as one structured line to the
// function log. Reactivation requests are also emailed to John's inbox via
// Resend so they do not sit in the log unseen. No cookies are set.

var FIELD_ORDER = ["name", "company", "trade", "license", "quote_count", "contact"];

function orderedFields(record) {
  var lines = [];
  var seen = {};
  FIELD_ORDER.forEach(function (k) {
    if (record[k] !== undefined && record[k] !== null && record[k] !== "") {
      lines.push(k + ": " + record[k]);
      seen[k] = true;
    }
  });
  Object.keys(record).forEach(function (k) {
    if (k === "action" || k === "received_at" || seen[k]) return;
    var v = record[k];
    if (v === undefined || v === null || v === "") return;
    lines.push(k + ": " + (typeof v === "object" ? JSON.stringify(v) : v));
  });
  return lines;
}

async function emailReactivation(record) {
  var key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log("ferrumline-action reactivation email skipped: RESEND_API_KEY not set");
    return;
  }
  var who = record.company || record.name || "unknown";
  var payload = {
    from: "FerrumLine <john@ferrumline.com>",
    to: ["urielpro78@gmail.com"],
    subject: "Reactivation form submission - " + who,
    text:
      "New submission from the ferrumline.com/reactivation/ form.\n\n" +
      orderedFields(record).join("\n") +
      "\n\nReceived: " + record.received_at + "\n"
  };
  if (record.contact && String(record.contact).indexOf("@") !== -1) {
    payload.reply_to = String(record.contact);
  }
  try {
    var resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    var out = await resp.text();
    console.log("ferrumline-action reactivation email status " + resp.status + " " + out);
  } catch (e) {
    console.log("ferrumline-action reactivation email failed: " + (e && e.message ? e.message : e));
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "POST only" });
    return;
  }
  var body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = { raw: body }; }
  }
  var record = { received_at: new Date().toISOString() };
  if (body && typeof body === "object") {
    for (var k in body) record[k] = body[k];
  }
  console.log("ferrumline-action " + JSON.stringify(record));
  if (record.action === "reactivation_request") {
    await emailReactivation(record);
  }
  res.status(200).json({ ok: true });
};
