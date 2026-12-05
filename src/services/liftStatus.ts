import type { LiftStatus, Resort } from '../types';

interface LiftieResponse {
  id: string;
  name: string;
  lifts: {
    status: Record<string, string>;
    stats: {
      open: number;
      closed: number;
      hold: number;
      scheduled: number;
      percentage: {
        open: number;
        closed: number;
        hold: number;
        scheduled: number;
      };
    };
  };
  timestamp: {
    lifts: string;
  };
}

// Fetch lift status from Liftie API (works for Niseko)
async function fetchLiftieStatus(resortId: string): Promise<LiftStatus> {
  // Use Vite proxy to avoid CORS issues
  const proxyUrl = `/api/liftie/resort/${resortId}`;
  const response = await fetch(proxyUrl);
  if (!response.ok) {
    throw new Error(`Liftie API error: ${response.status}`);
  }

  const data: LiftieResponse = await response.json();

  const lifts: Record<string, 'open' | 'closed' | 'hold' | 'scheduled'> = {};
  for (const [name, status] of Object.entries(data.lifts.status)) {
    lifts[name] = status as 'open' | 'closed' | 'hold' | 'scheduled';
  }

  return {
    open: data.lifts.stats.open,
    closed: data.lifts.stats.closed,
    hold: data.lifts.stats.hold,
    total: data.lifts.stats.open + data.lifts.stats.closed + data.lifts.stats.hold + data.lifts.stats.scheduled,
    percentage: data.lifts.stats.percentage.open,
    lifts,
    lastUpdated: data.timestamp.lifts,
  };
}

// Scrape lift status from resort websites using Vite proxy
async function scrapeResortStatus(resortId: string): Promise<LiftStatus | null> {
  // Use Vite proxy to avoid CORS issues
  const proxyUrl = `/api/scrape/${resortId}`;

  try {
    const response = await fetch(proxyUrl);
    if (!response.ok) {
      throw new Error(`Scrape error: ${response.status}`);
    }

    const html = await response.text();

    // Parse based on resort
    switch (resortId) {
      case 'rusutsu':
        return parseRusutsuStatus(html);
      case 'kiroro':
        return parseKiroroStatus(html);
      default:
        return null;
    }
  } catch (error) {
    console.error(`Failed to scrape ${resortId}:`, error);
    return null;
  }
}

// Parse Rusutsu lift status from HTML
function parseRusutsuStatus(html: string): LiftStatus {
  const lifts: Record<string, 'open' | 'closed' | 'hold' | 'scheduled'> = {};
  let open = 0;
  let closed = 0;

  // Look for lift status patterns in the HTML
  // Rusutsu uses tables with lift names and status indicators
  const liftPattern = /<tr[^>]*>.*?<td[^>]*>([^<]+)<\/td>.*?<td[^>]*class="[^"]*?(open|close|closed)[^"]*?"[^>]*>/gi;
  let match;

  while ((match = liftPattern.exec(html)) !== null) {
    const liftName = match[1].trim();
    const status = match[2].toLowerCase();

    if (liftName && !liftName.includes('Course')) {
      const liftStatus = status === 'open' ? 'open' : 'closed';
      lifts[liftName] = liftStatus;
      if (liftStatus === 'open') open++;
      else closed++;
    }
  }

  // Alternative pattern for status icons
  const iconPattern = /class="lift-name"[^>]*>([^<]+)<.*?class="status-(open|closed|close)"/gi;
  while ((match = iconPattern.exec(html)) !== null) {
    const liftName = match[1].trim();
    const status = match[2].toLowerCase();

    if (liftName && !lifts[liftName]) {
      const liftStatus = status === 'open' ? 'open' : 'closed';
      lifts[liftName] = liftStatus;
      if (liftStatus === 'open') open++;
      else closed++;
    }
  }

  const total = open + closed;
  return {
    open,
    closed,
    hold: 0,
    total,
    percentage: total > 0 ? Math.round((open / total) * 100) : 0,
    lifts,
  };
}

// Parse Kiroro lift status from HTML
function parseKiroroStatus(html: string): LiftStatus {
  const lifts: Record<string, 'open' | 'closed' | 'hold' | 'scheduled'> = {};
  let open = 0;
  let closed = 0;

  // Kiroro uses specific markers for lift status
  const liftPattern = /([A-Za-z0-9\s]+(?:Gondola|Lift|Chair|Express))[^○×]*([○×])/gi;
  let match;

  while ((match = liftPattern.exec(html)) !== null) {
    const liftName = match[1].trim();
    const status = match[2];

    const liftStatus = status === '○' ? 'open' : 'closed';
    lifts[liftName] = liftStatus;
    if (liftStatus === 'open') open++;
    else closed++;
  }

  const total = open + closed;
  return {
    open,
    closed,
    hold: 0,
    total,
    percentage: total > 0 ? Math.round((open / total) * 100) : 0,
    lifts,
  };
}

// Main function to fetch lift status for a resort
export async function fetchLiftStatus(resort: Resort): Promise<LiftStatus | null> {
  if (!resort.liftStatusType) {
    return null;
  }

  try {
    if (resort.liftStatusType === 'liftie') {
      // Use 'niseko' as the liftie resort ID
      const liftieId = resort.id === 'niseko-united' ? 'niseko' : resort.id;
      return await fetchLiftieStatus(liftieId);
    } else if (resort.liftStatusType === 'scrape') {
      return await scrapeResortStatus(resort.id);
    }
  } catch (error) {
    console.error(`Failed to fetch lift status for ${resort.name}:`, error);
  }

  return null;
}
