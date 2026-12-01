---
title: Website launch and handover update
subtitle: Where the Beco Interiors platform stands, what Beco owns, and the decisions we need from you
client: Beco Interiors
client_logo: theme/assets/beco-logo.png
docid: BRX-BEC-2026-01
version: "1.0"
date: 10 November 2026
author: Brightex Solutions
---

To the Beco Interiors team,

The new Beco Interiors website is live at beco.co.ke, and the project is complete and closed on
our side. The balance payment of KES 50,000 has been received in full, and nothing is
outstanding. Thank you for the trust, the steady flow of content from your team, and the quick
feedback throughout the build.

We need a few decisions from you, listed under "Next steps" at the end. Ongoing support is set
out in a separate document, *Website care plans* (BRX-BEC-2026-02).

## What is live

| Part | What it does | Used by |
|------|----------------------------------|----------|
| Website, beco.co.ke | Product categories, product pages, offers and sale prices, and the quote request form | Customers |
| Quotation system | Turns a request into a priced, branded quotation that can be sent by email or WhatsApp | Beco sales team |
| Operations dashboard, dashboard.beco.co.ke | Products, prices, photos, quotes, pop ups and user accounts, all managed by Beco | Beco team |

## Handover

In the absence of the two directors, we met Irene and Abdi and walked them through how the
platform works: how products and quotes flow through the system, how the dashboard is used day
to day, and where everything is hosted. Both have dashboard access and can manage products,
prices and quotes without Brightex.

Two handbooks go with this update:

- **Platform summary**, for Beco's management: what the platform does and what is still open
- **Technical handbook**, for any developer who works on the platform in future

## What Beco owns

As agreed at the start of the project, the accounts that hold Beco's name and data belong to
Beco, so the business never depends on Brightex to keep running.

| Account | What it holds | Held by |
|----------|------------------|------|
| beco.co.ke domain and Cloudflare | The web address and its settings | Beco |
| Supabase, Cloudflare R2 and Resend | The database, product images and quote emails | Beco |
| Zoho Mail | The company email | Beco |
| Google Search Console, Analytics and Business Profile | Search, visitor figures and the Google listing | Beco |
| Google Drive, BECO BACKUPS folder | Twice weekly backups of the database | Beco |
| Brightex server | The running website and dashboard | Brightex |
| Code repository | The website and dashboard source code | Brightex |

Anything Brightex holds can be shared with or transferred to Beco at any time on request, and is
handed over in full if the engagement ends. The code repository, for example, can be sent to
the Beco team as a complete archive, and the website moved to hosting in Beco's own name.

::: keep
## How it fits together

<figure>
<svg xml:space="preserve" viewBox="0 0 640 220" xmlns="http://www.w3.org/2000/svg" font-family="Carlito, sans-serif">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill="#5E6573"/>
    </marker>
  </defs>
  <g stroke="#5E6573" stroke-width="1.2" fill="none">
    <path d="M120,110 H157" marker-end="url(#arrow)"/>
    <path d="M290,95 L327,62" marker-end="url(#arrow)"/>
    <path d="M290,125 L327,158" marker-end="url(#arrow)"/>
    <path d="M470,50 H482 V21 H494" marker-end="url(#arrow)"/>
    <path d="M482,50 V51 H494" marker-end="url(#arrow)"/>
    <path d="M482,50 V81 H494" marker-end="url(#arrow)"/>
  </g>
  <g fill="#1B2333" font-size="12">
    <rect x="1" y="80" width="119" height="60" rx="4" fill="#F3F4F6" stroke="#D3D6DC"/>
    <text x="60" y="106" text-anchor="middle" font-weight="bold">Customers and</text>
    <text x="60" y="122" text-anchor="middle" font-weight="bold">the Beco team</text>
    <rect x="160" y="75" width="130" height="70" rx="4" fill="#FFFFFF" stroke="#1B2333" stroke-width="1.2"/>
    <text x="225" y="102" text-anchor="middle" font-weight="bold">beco.co.ke</text>
    <text x="225" y="119" text-anchor="middle" font-size="10.5" fill="#5E6573">Cloudflare protects</text>
    <text x="225" y="133" text-anchor="middle" font-size="10.5" fill="#5E6573">and routes traffic</text>
    <rect x="330" y="20" width="140" height="60" rx="4" fill="#FFFFFF" stroke="#1B2333" stroke-width="1.2"/>
    <text x="400" y="46" text-anchor="middle" font-weight="bold">Website and dashboard</text>
    <text x="400" y="63" text-anchor="middle" font-size="10.5" fill="#5E6573">Brightex server</text>
    <rect x="330" y="140" width="140" height="60" rx="4" fill="#FFFFFF" stroke="#1B2333" stroke-width="1.2"/>
    <text x="400" y="166" text-anchor="middle" font-weight="bold">Company email</text>
    <text x="400" y="183" text-anchor="middle" font-size="10.5" fill="#5E6573">Zoho Mail</text>
    <rect x="497" y="8" width="142" height="26" rx="4" fill="#F3F4F6" stroke="#D3D6DC"/>
    <text x="568" y="25" text-anchor="middle" font-size="10.5">Database · Supabase</text>
    <rect x="497" y="38" width="142" height="26" rx="4" fill="#F3F4F6" stroke="#D3D6DC"/>
    <text x="568" y="55" text-anchor="middle" font-size="10.5">Product images · Cloudflare R2</text>
    <rect x="497" y="68" width="142" height="26" rx="4" fill="#F3F4F6" stroke="#D3D6DC"/>
    <text x="568" y="85" text-anchor="middle" font-size="10.5">Quote emails · Resend</text>
  </g>
</svg>
<figcaption>Every visit and every email to beco.co.ke passes through Cloudflare, which sends visitors to the website and email to Zoho.</figcaption>
</figure>
:::

## Company email

When the domain moved to Cloudflare, only part of Zoho Mail's setup came across with it, and
email from beco.co.ke started landing in spam. We restored the missing records, the ones that
prove an email really comes from Beco, and email from beco.co.ke now lands in the inbox as it
should.

## Backups

The database, which holds every product, price and quote, is backed up automatically twice
a week, on Monday and Thursday. Each backup is encrypted and stored in the BECO BACKUPS folder of Beco's own Google
Drive, with the last 8 weeks kept. Because the backups sit in Beco's account, they stay with
Beco whatever happens to the platform or to Brightex.

## Domain renewal

The beco.co.ke domain was registered on 25 March 2026 and renews every year for KES 1,500,
paid to the domain registrar by M-Pesa. **The next renewal is due on 27 March 2027.** If it
lapses, the website and the company email both stop working.

| Option | What happens | Cost to Beco |
|---|---|---|
| Beco renews directly | Your team pays the registrar by M-Pesa before the due date | KES 1,500 a year |
| Brightex renews for you | We track the due date, renew the domain and confirm it to you | KES 1,500 registrar fee plus a KES 1,500 service fee a year, fee waived on the Premium care plan |

## Hosting

The website and dashboard run on Brightex's own server, which Brightex manages and keeps
running. Hosting is billed separately from the care plans.

| Item | Detail |
|---|---|
| Hosting fee | USD 20 a month plus VAT, USD 23 in total |
| Payable to | Brightex Solutions |
| Due | By the 5th of each month |

::: keep
## Next steps

1. **Choose a care plan.** The options are in *Website care plans* (BRX-BEC-2026-02). Tick one
   on its last page, sign it and send it back.
2. **Choose how the domain is renewed**, on the same page.
3. **Pay hosting** of USD 23 by the 5th of each month.
4. **Send us any new feature ideas**, and we will scope and quote them.

Thank you again for the partnership. We look forward to supporting Beco as the platform grows.

Kind regards,

**Godwin Ochieng**<br>
Brightex Solutions<br>
info.brightexsolutions@gmail.com · +254 741 980 127<br>
brightexsolutions.co.ke
:::
