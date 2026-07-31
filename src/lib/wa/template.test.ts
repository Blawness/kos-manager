import { describe, expect, it } from "vitest";
import {
  DEFAULT_WA_TEMPLATE,
  renderTemplate,
  SUPPORTED_PLACEHOLDERS,
  type TemplateVars,
  validateTemplate,
} from "./template";

const VARS: TemplateVars = {
  nama: "Budi Santoso",
  kamar: "Kamar A1",
  periode: "Agustus 2026",
  jumlah: "Rp1.500.000",
  jatuh_tempo: "5 Agustus 2026",
};

describe("validateTemplate", () => {
  it("returns no unknown placeholders for the default template", () => {
    expect(validateTemplate(DEFAULT_WA_TEMPLATE)).toEqual([]);
  });

  it("accepts every supported placeholder", () => {
    const template = SUPPORTED_PLACEHOLDERS.map((p) => `{${p}}`).join(" ");
    expect(validateTemplate(template)).toEqual([]);
  });

  it("detects unknown placeholders, distinct and in first-seen order", () => {
    const template = "Halo {nama}, {alamat} dan {telepon} lalu {alamat}.";
    expect(validateTemplate(template)).toEqual(["alamat", "telepon"]);
  });

  it("returns an empty array for a template without placeholders", () => {
    expect(validateTemplate("Halo, mohon segera membayar.")).toEqual([]);
  });
});

describe("renderTemplate", () => {
  it("substitutes every supported placeholder", () => {
    const template =
      "Halo {nama}, kamar {kamar} periode {periode} sebesar {jumlah} " +
      "jatuh tempo {jatuh_tempo}.";
    expect(renderTemplate(template, VARS)).toBe(
      "Halo Budi Santoso, kamar Kamar A1 periode Agustus 2026 sebesar " +
        "Rp1.500.000 jatuh tempo 5 Agustus 2026.",
    );
  });

  it("renders the default template with real values", () => {
    const out = renderTemplate(DEFAULT_WA_TEMPLATE, VARS);
    expect(out).toContain("Budi Santoso");
    expect(out).toContain("Kamar A1");
    expect(out).toContain("Agustus 2026");
    expect(out).toContain("Rp1.500.000");
    expect(out).toContain("5 Agustus 2026");
    expect(out).not.toMatch(/\{[a-z_]+\}/);
  });

  it("throws when the template uses an unknown placeholder", () => {
    expect(() => renderTemplate("Halo {nama} di {alamat}.", VARS)).toThrow(
      /alamat/,
    );
  });
});
