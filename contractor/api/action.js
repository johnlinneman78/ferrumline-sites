// FerrumLine action endpoint.
// Receives the counted-action records from the tracking snippet on the site
// (sample views, phone and email clicks, pricing views) and trial requests
// from the signup form. Each record is written as one structured line to the
// function log. There is no database behind this yet: the log is the record
// until a table is wired up. No personal data beyond what a visitor types
// into the trial form is stored, and no cookies are set.

module.exports = function handler(req, res) {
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
  res.status(200).json({ ok: true });
};
