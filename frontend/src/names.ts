// Split a name for display as first name over the rest of the name:
// "Charlie Houston-Brown" -> ["Charlie", "Houston-Brown"]. Single names stay on one line.
export function nameLines(name: string): string[] {
  const trimmed = name.trim();
  const i = trimmed.indexOf(' ');
  return i === -1 ? [trimmed] : [trimmed.slice(0, i), trimmed.slice(i + 1).trim()];
}
