

import {
  buildMonthlyAlertEmail,
  buildMonthlyAlertSubject,
  buildMonthlyAlertText,
  type MonthlyAlertItem,
} from "./monthly-alert-email";

const item: MonthlyAlertItem = {
  dueDate: "14 Mar 2025",
  item: "MOT",
  registration: "LK21 XPT",
  vehicle: "Ford Transit Custom",
};

describe("buildMonthlyAlertSubject", () => {
  it("adds an s for a single item", () => {
    expect(buildMonthlyAlertSubject([item])).toBe("1 fleet item needs your attention");
    expect(buildMonthlyAlertSubject([item, item])).toBe("2 fleet items need your attention");
  });

  it("handles an empty list", () => {
    expect(buildMonthlyAlertSubject([])).toBe("0 fleet items need your attention");
  });
});

describe("buildMonthlyAlertText", () => {
  it("starts with the check-in heading", () => {
    const text = buildMonthlyAlertText([item]);

    expect(text.split("\n")[0]).toBe("Your monthly FleetGlance fleet check-in");
    expect(text).toContain("Open FleetGlance: https://fleetglance.co.uk");
  });

  it("renders one line per item with all fields", () => {
    const text = buildMonthlyAlertText([item]);

    expect(text).toContain("LK21 XPT · Ford Transit Custom · MOT · 14 Mar 2025");
  });

  it('defaults the due date to "Review soon"', () => {
    const aligned: MonthlyAlertItem = { item: "Service", registration: "YR19 KDV", vehicle: "Merc" };

    expect(buildMonthlyAlertText([aligned])).toContain("YR19 KDV · Merc · Service · Review soon");
  });
});

describe("buildMonthlyAlertEmail", () => {
  it("renders a full HTML document with a header and CTA", () => {
    const html = buildMonthlyAlertEmail([item]);

    expect(html).toContain("<html>");
    expect(html).toContain("Your monthly fleet check-in");
    expect(html).toContain("Open FleetGlance");
    expect(html).toContain("fleetglance.co.uk");
  });

  it("renders each item as a table row", () => {
    const html = buildMonthlyAlertEmail([item]);

    expect(html).toContain("<tr>");
    expect(html).toContain(
      '<td style="padding:14px 16px;border-bottom:1px solid #e5e7eb;font-weight:700;color:#17202a">LK21 XPT</td>'
    );
    expect(html).toContain(">Ford Transit Custom</td>");
    expect(html).toContain(">MOT</td>");
    expect(html).toContain(">14 Mar 2025</td>");
  });

  it('defaults missing due dates to "Review soon"', () => {
    const aligned: MonthlyAlertItem = {
      detail: "Brake hose",
      item: "Recall",
      registration: "MA72 ROU",
      vehicle: "Vivaro",
    };
    const html = buildMonthlyAlertEmail([aligned]);

    expect(html).toContain(">Review soon</td>");
  });

  it("escapes HTML in user-controlled fields", () => {
    const malicious: MonthlyAlertItem = {
      item: "Recall",
      registration: "<script>alert(1)</script>",
      vehicle: "\"quoted\" & <b>bold</b> 'single'",
    };
    const html = buildMonthlyAlertEmail([malicious]);

    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&quot;quoted&quot; &amp; &lt;b&gt;bold&lt;/b&gt; &#039;single&#039;");
    expect(html).not.toContain("<b>");
  });

  it("emits an empty body when there are no items", () => {
    const html = buildMonthlyAlertEmail([]);

    expect(html).toContain("<tbody></tbody>");
  });
});
