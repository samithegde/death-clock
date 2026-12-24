/** Calendar month and day followed by local, 24-hour time. */
export function clockValues(date: Date): string[] {
  return [date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()]
    .map(value => String(value).padStart(2, "0"));
}