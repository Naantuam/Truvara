// Initials for avatars: "Nathaniel Longmore" -> "NL", "ada@x.com" -> "A".
export function initialsFor(nameOrEmail) {
  const source = String(nameOrEmail || "").trim();
  if (!source) return "?";
  const words = source.includes("@") ? [source] : source.split(/\s+/);
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}
