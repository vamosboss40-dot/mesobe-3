import { defineEventHandler, readBody } from "h3";
import { z } from "zod";

import { json } from "../../../lib/mesobe.js";
import { startBroadcast } from "../../../lib/notifications.js";
import { requireAdmin } from "../../../lib/wallet.js";

const body = z.object({
  text: z.string().trim().max(4096).nullish(),
  imageUrl: z
    .string()
    .trim()
    .url()
    .startsWith("https://")
    .max(500)
    .nullish(),
});

const CAPTION_MAX = 1024;

export default defineEventHandler(async (event) => {
  const admin = requireAdmin(event.req);
  if (admin instanceof Response) return admin;

  const parsed = body.safeParse(await readBody(event).catch(() => null));
  if (!parsed.success) return json({ error: "Check the text and image link." }, 400);

  const text = parsed.data.text ?? "";
  const photo = parsed.data.imageUrl || null;
  if (!text && !photo) return json({ error: "Add a message or an image." }, 400);
  if (photo && text.length > CAPTION_MAX) {
    return json({ error: `With an image, the text must be ${CAPTION_MAX} characters or less.` }, 400);
  }

  const recipients = await startBroadcast({ text, photo });
  return json({ recipients });
});
