# Admin guide

Sign in at **/admin** (e.g. `https://www.arkaseeds.com/admin`). Works on phones too – use the ☰ menu.

## Languages (English / తెలుగు / हिन्दी)

Every form has **English | తెలుగు | हिन्दी** tabs at the top. Type the English text first, then switch tabs to
add the translations. Anything left empty shows the English text on the Telugu/Hindi pages.
An orange number on a tab tells you how many fields still need translating.
Numbers, options, photos and prices are the same in every language.

## Enquiries

When a visitor sends the enquiry form:

1. it is saved under **Enquiries** (marked *New*),
2. an email goes to the addresses in **Settings → Enquiry emails**,
3. the visitor's WhatsApp opens with their details ready to send to your WhatsApp number.

Open an enquiry to **Call** or **Reply on WhatsApp**, set its status (New → Contacted → Converted / Closed)
and keep notes. **Export CSV** downloads the list for Excel (filters apply).
Spam caught by the hidden anti-bot field is filed under the *Spam* filter.

## Products

**Products → Add product**:

- **Category** decides which specification fields appear (e.g. paddy shows grain type, tillers…).
- **Variety name** and **web address** (filled in automatically – keep it short, e.g. `rnr-15048`).
  Changing the web address later is safe: the old link redirects automatically.
- **Specifications**: fill what is printed on the brochure/bag. Empty fields are not shown.
  - *Duration*: choose “Same for all seasons” or “Different per season” (e.g. Kharif 130–135, Rabi 120–125).
  - *Number ranges*: From–To, plus an optional word before (e.g. “Medium”) and a note after.
  - *Lists*: one point per line.
- **Images**: Add → upload or pick from the library. The first image is the main one (bag photo works best,
  at least 1000 px wide). Use ↑ ↓ or *Make main* to reorder.
- **Pack sizes & prices**: size (kg/g), price and optional MRP. Prices only show on the website if
  **Settings → Prices** is on (or *Always show* is chosen for this product).
- **Badges**: highlights like *High Yield*, *Disease Resistant*.
- **Visibility**: hide a product without deleting it; *Feature on home page* puts it in the home page list.
- **SEO**: optional custom Google title/description – a preview shows how it looks.

In the product list: click *Visible/Hidden* or the ★ to toggle quickly, ↑ ↓ to change the order,
the copy icon to duplicate a similar variety (the copy starts hidden).

## Categories & fields

Each crop category has a **template** of specification fields. To add a new crop (e.g. *Hybrid Cotton*):

1. **Categories & fields → Add category** – name, short label, photo, description. Save.
2. In the category, **Add field** for each detail on its brochure page:

| Field type | Use for | Example |
| --- | --- | --- |
| Short text | one line | Leaf character |
| Paragraph | longer text | Description |
| Bullet list | several points | Specific features |
| Number range | min–max with unit | Plant height 95–100 cm |
| Duration by season | days, optionally per season | Crop duration |
| Single choice | one option from a list | Grain type |
| Multiple choice | several options | Suitable soils |
| Seasons | Kharif / Rabi / Summer ticks | Cultivation period |
| Number | one number with unit | Seed rate |
| Link | web address | Video |

Field options: *Show on product cards* (keep to 1–2), *Use as a filter* (choices, seasons, duration),
*Show in comparison*, *Required*. Turn off **Show this field** to hide it without losing data.

**Fields for all categories** holds details shared by every product (seed rate, sowing time, video).

## Page content

**Page content** edits the home page banner, “why choose us” boxes, facility section, the call-to-action box,
the About page and the footer text – in all three languages, with photos.

## Settings

- **Contact & WhatsApp** – phone, WhatsApp number (with country code), email, address, map links, social links.
- **Prices** – show or hide prices on the whole website (hidden by default).
- **Enquiry emails** – who receives enquiries, thank-you email to visitors, mail server (SMTP) and **Send test email**.
- **Company & logo** – name, taglines, optional logo image.
- **SEO & analytics** – home page Google title/description, Search Console code, Google Analytics ID.

## Images

**Images** is the photo library. Click a photo to add a description (*alt text* – helps Google and blind
visitors) in each language, or to delete it. Photos are converted to fast, mobile-friendly sizes automatically.

## Admin users and security

- **Admin users** (super admins only): add *Editors* (manage everything except admin users) or *Super admins*.
- **My account**: change your password, or *Log out everywhere* if a phone is lost.
- After 8 wrong passwords an account is locked for 15 minutes.
- **Activity log** shows who changed what.
- **Redirects** lists old links that forward to new ones (added automatically when a web address changes).
