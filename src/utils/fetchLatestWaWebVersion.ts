import axios, { AxiosRequestConfig } from 'axios';
import { fetchLatestBaileysVersion, WAVersion } from 'baileys';

/** A WhatsApp Web version pinned by the operator (CS_WA_VERSION, e.g. 2.3000.1056658690), or undefined. */
export const pinnedWaWebVersion = (value: string | undefined): WAVersion | undefined => {
  const parts = (value ?? '').split('.').map(Number);
  return parts.length === 3 && parts.every((n) => Number.isInteger(n) && n > 0) ? (parts as WAVersion) : undefined;
};

export const fetchLatestWaWebVersion = async (options: AxiosRequestConfig<{}>) => {
  // Hosts whose IPs web.whatsapp.com rate-limits cannot look the version up; an operator pin always wins.
  const pinned = pinnedWaWebVersion(process.env.CS_WA_VERSION);
  if (pinned) return { version: pinned, isLatest: true };

  try {
    const { data } = await axios.get('https://web.whatsapp.com/sw.js', {
      ...options,
      responseType: 'json',
    });

    const regex = /\\?"client_revision\\?":\s*(\d+)/;
    const match = data.match(regex);

    if (!match?.[1]) {
      return {
        version: (await fetchLatestBaileysVersion()).version as WAVersion,
        isLatest: false,
        error: {
          message: 'Could not find client revision in the fetched content',
        },
      };
    }

    const clientRevision = match[1];

    return {
      version: [2, 3000, +clientRevision] as WAVersion,
      isLatest: true,
    };
  } catch (error) {
    return {
      version: (await fetchLatestBaileysVersion()).version as WAVersion,
      isLatest: false,
      error,
    };
  }
};
