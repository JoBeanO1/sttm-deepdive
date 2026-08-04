// src/api.js

function isMetadataHeader(text) {
  if (!text) return true;
  const lower = text.toLowerCase().trim();
  return (
    // English terms
    lower.includes('mehla') || lower.includes('mehl:') || lower.includes('raag ') ||
    lower.startsWith('slok') || lower.startsWith('chhant') || lower.startsWith('pauree') ||
    // Gurmukhi terms
    text.includes('ਮਹਲਾ') || text.includes('ਮਃ') || text.includes('ਰਾਗੁ') ||
    text.includes('ਸਲੋਕ') || text.includes('ਛੰਤ') || text.includes('ਪਉੜੀ')
  );
}

/**
 * Deep text scavenger that recursively searches any block or array
 * for valid translation or text properties.
 */
function findStringsInObject(obj) {
  let results = [];
  if (!obj) return results;
  
  if (typeof obj === 'string') {
    if (obj.trim().length > 0) results.push(obj);
  } else if (Array.isArray(obj)) {
    for (const item of obj) {
      results = results.concat(findStringsInObject(item));
    }
  } else if (typeof obj === 'object') {
    // Prioritize direct translation or text strings used by BaniDB schemas
    const directStr = obj.translation || obj.text;
    if (typeof directStr === 'string' && directStr.trim().length > 0) {
      results.push(directStr);
    } else {
      // Otherwise recursively look through all internal sub-keys
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          results = results.concat(findStringsInObject(obj[key]));
        }
      }
    }
  }
  return results;
}

/**
 * Parses the root payload using the deep scavenger function.
 */
function extractEnglishFromPayload(data) {
  const rawLines = data.verses || data.line || data.lines || [];
  const cleanEnglish = [];
  const cleanGurmukhi = [];

  if (Array.isArray(rawLines)) {
    for (const line of rawLines) {
      // Extract Gurmukhi Unicode
      const gurmukhiStr = line.verse?.unicode || line.unicode || line.verse?.gurmukhi || line.gurmukhi || '';
      
      // Extract English (Prioritize Sant Singh Khalsa)
      const enObj = line.translation?.en;
      const englishStr = enObj?.ss?.translation || enObj?.ss || enObj?.sant_singh_khalsa || findStringsInObject(enObj)[0] || '';

      // Skip this entire line if EITHER language is a metadata header
      if (isMetadataHeader(englishStr) || isMetadataHeader(gurmukhiStr)) {
        continue;
      }

      if (englishStr) cleanEnglish.push(englishStr);
      if (gurmukhiStr) cleanGurmukhi.push(gurmukhiStr);
    }
  }

  return {
    english: cleanEnglish.length > 0 ? cleanEnglish : ['No translation available.'],
    gurmukhi: cleanGurmukhi.length > 0 ? cleanGurmukhi : ['']
  };
}

export async function fetchEnglishTranslations(shabadId = 1) {
  const url = `https://api.banidb.com/v2/shabads/${shabadId}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
  
  const data = await response.json();
  return extractEnglishFromPayload(data).english;
}

export async function fetchShabadPool(startId = 1, count = 15) {
  const fetchPromises = [];

  for (let i = startId; i < startId + count; i++) {
    const url = `https://api.banidb.com/v2/shabads/${i}`;
    const fetchWrapper = fetch(url)
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        const result = extractEnglishFromPayload(data);
        return result.english.length > 0 ? { id: i, lines: result.english, gurmukhiLines: result.gurmukhi } : null;
      })
      .catch(() => null);

    fetchPromises.push(fetchWrapper);
  }

  const results = await Promise.all(fetchPromises);
  return results.filter(shabad => shabad !== null);
}

export async function fetchShabadsByQuery(query, addNear = false) {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const isGurmukhi = /[\u0A00-\u0A7F]/.test(trimmed);
  const encoded = encodeURIComponent(trimmed);

  const searchTypesToTry = isGurmukhi ? [2, 0, 3] : [3, 2];
  let rawVerses = [];

  for (const st of searchTypesToTry) {
    try {
      const url = `https://api.banidb.com/v2/search/${encoded}?searchtype=${st}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const matches = data.verses || data.results || data.shabads || [];
        if (Array.isArray(matches) && matches.length > 0) {
          rawVerses = matches;
          break;
        }
      }
    } catch (e) {
      console.warn(`Search attempt with searchtype=${st} failed`, e);
    }
  }

  const uniqueIds = [];
  for (const item of rawVerses) {
    const id = item.shabadId || item.shabad_id || item.shabad?.id || item.id;
    if (id && !uniqueIds.includes(id)) {
      uniqueIds.push(id);
    }
    if (uniqueIds.length >= 15) break;
  }

  if (uniqueIds.length === 0) {
    throw new Error(`No Shabads found matching "${trimmed}". Try another Gurmukhi or English word.`);
  }

  const targetIds = addNear ? (() => {
    const expanded = [];
    for (const id of uniqueIds) {
      if (id > 1) expanded.push(id - 1);
      expanded.push(id);
      expanded.push(id + 1);
    }

    const deduped = [];
    for (const id of expanded) {
      if (id && id > 1 && !deduped.includes(id)) {
        deduped.push(id);
      }
      if (deduped.length >= 20) break;
    }

    return deduped;
  })() : uniqueIds;

  const poolPromises = targetIds.map(async (id) => {
    try {
      const res = await fetch(`https://api.banidb.com/v2/shabads/${id}`);
      if (!res.ok) return null;
      const data = await res.json();
      const result = extractEnglishFromPayload(data);
      return result.english.length > 0 ? { id, lines: result.english, gurmukhiLines: result.gurmukhi } : null;
    } catch {
      return null;
    }
  });

  const results = await Promise.all(poolPromises);
  return results.filter((item) => item !== null);
}

export async function fetchRandomShabadPool(count = 15) {
  const fetchPromises = [];

  for (let i = 0; i < count; i++) {
    const randomId = Math.floor(Math.random() * 5000) + 1;
    const url = `https://api.banidb.com/v2/shabads/${randomId}`;
    const fetchWrapper = fetch(url)
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json();
        const result = extractEnglishFromPayload(data);
        return result.english.length > 0 ? { id: randomId, lines: result.english, gurmukhiLines: result.gurmukhi } : null;
      })
      .catch(() => null);

    fetchPromises.push(fetchWrapper);
  }

  const results = await Promise.all(fetchPromises);
  return results.filter((shabad) => shabad !== null);
}
