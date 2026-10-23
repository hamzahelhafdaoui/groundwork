import { describe, expect, it } from "vitest";
import { assertSafePreviewUrl } from "../src/lib/media/link-preview";

describe("SSRF link preview guard", () => {
  it("allows public https URLs", () => {
    expect(assertSafePreviewUrl("https://example.com/x").hostname).toBe(
      "example.com",
    );
  });

  it("blocks localhost and metadata", () => {
    expect(() => assertSafePreviewUrl("http://localhost/admin")).toThrow();
    expect(() =>
      assertSafePreviewUrl("http://169.254.169.254/latest/meta-data"),
    ).toThrow();
    expect(() => assertSafePreviewUrl("http://127.0.0.1/")).toThrow();
    expect(() => assertSafePreviewUrl("file:///etc/passwd")).toThrow();
  });
});
