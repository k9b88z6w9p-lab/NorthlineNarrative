// Paste into https://script.google.com while signed in to the Gmail account that should send.
// Then choose "setup" and press Run once. It sends today's reminders and repeats every morning.
const SITE = "https://northline-narrative-online.onrender.com";
const KEY = "PASTE_REMINDER_KEY";

function call(body) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const reply = UrlFetchApp.fetch(SITE + "/cron/reminders", {
      method: "post",
      contentType: "application/json",
      headers: { "x-reminder-key": KEY },
      payload: JSON.stringify(body),
      muteHttpExceptions: true,
    });
    if (reply.getResponseCode() === 200) return JSON.parse(reply.getContentText());
    Utilities.sleep(30000); // the free site may still be waking up
  }
  throw new Error("The site did not answer.");
}

function sendReminders() {
  const emails = call({}).emails;
  emails.forEach(function (m) {
    MailApp.sendEmail({ to: m.to, subject: m.subject, body: m.body, name: "Northline Narrative" });
    call({ sent: [m.userId] });
  });
  Logger.log(emails.length + " reminder email(s) sent");
}

function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("sendReminders").timeBased().everyDays(1).atHour(7)
    .inTimezone("Africa/Johannesburg").create();
  sendReminders();
}
