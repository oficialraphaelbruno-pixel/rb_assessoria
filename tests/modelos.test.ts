import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEMO_FEATURES, DEMO_MODELS, galleryImage } from "@/lib/demo-models";

describe("modelos de site", () => {
  it("todo modelo tem capa, recursos e uma imagem para cada item da galeria", () => {
    expect(new Set(DEMO_MODELS.map((m) => m.slug)).size).toBe(DEMO_MODELS.length);
    for (const m of DEMO_MODELS) {
      expect(m.heroImage && existsSync(`public${m.heroImage}`), m.slug).toBe(true);
      expect(DEMO_FEATURES[m.slug], m.slug).toBeTruthy();
      m.gallery.forEach((g, i) => expect(existsSync(`public${galleryImage(m.slug, i)}`), `${m.slug}: ${g}`).toBe(true));
    }
  });
});
