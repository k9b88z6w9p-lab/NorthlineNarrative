import { useState } from "react";

import { toast } from "~/components/fx";
import { today, toISO } from "~/lib/demo";
import { TOOLS, toCsv } from "~/lib/records";
import { exportData } from "~/server/api";

/** One spreadsheet holding every list, one block under the other. */
export function Backup() {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const data = await exportData();
      if (!data) return;
      const calendar = data.calendar.map((r) => ({
        id: r.id,
        title: r.title,
        detail: r.category,
        person: r.owner,
        amount: r.amount,
        due: r.due,
        done: r.response === "done" ? "Yes" : null,
      }));
      const blocks = [
        `"Obligation calendar"\r\n${toCsv("task", calendar)}`,
        ...data.tools.map((t) => `"${TOOLS[t.kind].name}"\r\n${toCsv(t.kind, t.rows)}`),
      ];
      const url = URL.createObjectURL(new Blob(["\uFEFF" + blocks.join("\r\n\r\n")], { type: "text/csv" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `northline-backup-${toISO(today())}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      toast("Could not make the backup. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card account">
      <h2>Your own copy</h2>
      <p className="muted">Download everything in your lists as one spreadsheet. Keep it somewhere safe.</p>
      <button type="button" className="ghost" disabled={busy} onClick={() => void download()}>
        {busy ? "Preparing…" : "Download all my data"}
      </button>
    </section>
  );
}
