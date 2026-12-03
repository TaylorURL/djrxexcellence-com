import { describe, expect, it } from "vitest";
import {
  agentPhone,
  contactPhone,
  officePhone,
  phoneLines,
  resolved,
  socialLinks,
} from "@/constants/site/SiteConfig";

describe("site config placeholders", () => {
  it("treats an unfilled token as absent", () => {
    expect(resolved("AGENT_EMAIL")).toBeNull();
    expect(resolved("SOCIAL_FACEBOOK_URL")).toBeNull();
    expect(resolved("")).toBeNull();
    expect(resolved("dylan@example.com")).toBe("dylan@example.com");
  });

  it("publishes only social links that have a real URL", () => {
    socialLinks.forEach((entry) => {
      expect(entry.url).toMatch(/^https?:\/\//);
    });
  });
});

describe("the numbers a caller is given", () => {
  it("ends on the office line, whether or not the cell is filled", () => {
    expect(phoneLines.at(-1)).toEqual({
      key: "office",
      label: "Office",
      number: officePhone,
    });
  });

  it("puts the cell first when there is one, and only then", () => {
    expect(phoneLines[0].number).toBe(contactPhone);
    expect(phoneLines).toHaveLength(agentPhone ? 2 : 1);
    if (agentPhone) expect(phoneLines[0].key).toBe("direct");
  });

  it("never prints an unfilled placeholder as a number", () => {
    for (const line of phoneLines) {
      expect(line.number).toMatch(/\d/);
      expect(resolved(line.number)).toBe(line.number);
    }
  });
});
