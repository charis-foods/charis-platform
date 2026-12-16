import { z } from "zod";

const WEB3FORMS_ACCESS_KEY = "ceabcdae-91e6-4f29-8935-ef48c511e1a1";
const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const WEB3FORMS_TIMEOUT_MS = 15000;

export const sendToWeb3Forms = async (fields: Readonly<Record<string, string>>): Promise<boolean> => {
  const controller = new AbortController();
  const timer = setTimeout(() => { controller.abort() }, WEB3FORMS_TIMEOUT_MS);
  try {
    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ access_key: WEB3FORMS_ACCESS_KEY, ...fields }),
      signal: controller.signal,
    });
    const result = z.object({ success: z.boolean() }).safeParse(await response.json());

    return result.success && result.data.success;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
};
