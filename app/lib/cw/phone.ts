// Bangladesh (+880): exactly 10 digits after the code, never a leading 0.
export function checkWhatsApp(code: string, raw: string): { ok: boolean; full: string; error?: string } {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return { ok: true, full: "" };
  if (code === "+880") {
    if (digits.startsWith("0")) return { ok: false, full: "", error: "Remove the leading 0 of the number (the +880 code already replaces it)." };
    if (digits.length !== 10) return { ok: false, full: "", error: "A Bangladesh WhatsApp number needs exactly 10 digits after +880 (without the first 0)." };
    return { ok: true, full: `+880${digits}` };
  }
  const full = `${code}${digits.replace(/^0+/, "")}`;
  return /^\+[0-9]{7,15}$/.test(full)
    ? { ok: true, full }
    : { ok: false, full: "", error: "The WhatsApp number is not valid." };
}

// for an already complete international number such as +8801XXXXXXXXX
export const isValidStoredWhatsApp = (v: string) =>
  v.startsWith("+880") ? /^\+880[1-9][0-9]{9}$/.test(v) : /^\+[0-9]{7,15}$/.test(v);