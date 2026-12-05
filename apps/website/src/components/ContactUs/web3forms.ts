import { z } from "zod";

const WEB3FORMS_ACCESS_KEY = "41f64529-b77b-4187-ba14-99d8ff6dda8a";
const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";

export const sendToWeb3Forms = async (fields: Readonly<Record<string, string>>): Promise<boolean> => {
  try {
    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ access_key: WEB3FORMS_ACCESS_KEY, ...fields }),
      signal: AbortSignal.timeout(15000),
    });
    const result = z.object({ success: z.boolean() }).safeParse(await response.json());

    return result.success && result.data.success;
  } catch {
    return false;
  }
};
