const BAD_WORDS = [
  'amk', 'amq', 'aq', 'orospu', 'piç', 'pic', 'sik', 'sikik', 'sikerim', 'siktir', 'sg',
  'yarrak', 'yarak', 'yarram', 'oç', 'oc', 'göt', 'got', 'ibne', 'kahpe', 'puşt', 'pust',
  'sikim', 'siktiğimin', 'siktirdiğim', 'dıbına', 'amına', 'aminakoyim', 'amınakoyim',
  'amınakoyayım', 'sikem', 'skeyim', 'amk.', 'aq.', 'bacını', 'şerefsiz', 'serefsiz'
];

export const filterProfanity = (text) => {
  if (!text) return text;
  let filtered = text;
  BAD_WORDS.forEach((word) => {
    // Kelime kökü ve kelime bazlı sansürleme
    const regex = new RegExp(`\\b${word}\\b|\\b${word}`, 'gi');
    filtered = filtered.replace(regex, (match) => '*'.repeat(match.length));
  });
  return filtered;
};

export const containsProfanity = (text) => {
  if (!text) return false;
  const lower = text.toLowerCase();
  return BAD_WORDS.some(word => {
    return lower.includes(word);
  });
};