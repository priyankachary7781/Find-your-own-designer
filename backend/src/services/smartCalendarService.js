function addWorkingDays(startDate, workingDays, blockedDates = []) {
  const blocked = new Set(
    blockedDates.map((date) => new Date(date).toISOString().slice(0, 10))
  );
  const result = new Date(startDate);
  let remainingDays = Math.max(0, Math.ceil(Number(workingDays) || 0));

  while (remainingDays > 0) {
    result.setUTCDate(result.getUTCDate() + 1);
    const weekday = result.getUTCDay();
    const dateKey = result.toISOString().slice(0, 10);
    if (weekday !== 0 && weekday !== 6 && !blocked.has(dateKey)) {
      remainingDays -= 1;
    }
  }

  return result;
}

module.exports = { addWorkingDays };