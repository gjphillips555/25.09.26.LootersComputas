# Looters Autoparts catalogue growth

## Import workflow

The admin importer is available at `/admin/parts-import` for authorised administrators. It accepts CSV files with up to 5,000 rows and sends them to the server in batches of 500.

The API validates each row and uses a deterministic fingerprint when an ID is not supplied, so re-importing the same supplier/title/vehicle/region combination updates the existing record rather than creating a duplicate. Rows are drafts by default. A row becomes public only when both `publish` and `stockConfirmed` are explicitly true.

The public catalogue exposes customer-facing part details and the calculated NZD estimate only. Supplier identity, supplier URLs and supplier costs remain private to the admin side.

## CSV columns

Required:
- `title`: clear part name
- `supplier`: internal supplier record name
- `cost`: supplier part cost, NZD
- `delivery`: supplier delivery cost, NZD (use 0 only when genuinely free or included)

Recommended:
- `make`, `model`, `description`, `category`
- `sourceRegion`: `New Zealand` or `Offshore`
- `supplierUrl`: private source listing or supplier product URL
- `imageUrl`, `imagePermission`: use only HTTPS images where reuse permission is documented
- `publish`, `stockConfirmed`: both must be true to publish and timestamp a stock check

A blank optional field is preferable to invented fitment, price, stock or condition information. Do not put supplier cost or supplier identity in the customer-facing description.

## Supplier acquisition order

These are sourcing leads, not claims that Looters has an account, feed access, or resale permission. Confirm terms and data rights before importing their content.

1. **TuiParts / participating dismantlers** — the TuiParts public site reports a large nationwide used-parts catalogue and provides a supported public Catalog API. Use that API and comply with its rate limits; do not bulk-copy pages or photos. Listing text and photos belong to the yards or their licensors, so confirm rights with the relevant yards before republishing.
2. **NZ Parts Online** — new Japanese truck, bus and aftermarket parts; request a permitted catalogue export or trade feed.
3. **One Stop Auto Parts** — broad new, used and imported parts range; request a supplier file/API and permission for customer-facing product data.
4. **AutoIgnite** — performance, OEM and aftermarket products; request an export and image-use terms.
5. **SPEED** — European and late-model American genuine/OE/aftermarket parts; request approved trade data access.
6. **Pan Pacific Auto Electrical** — specialist auto electrical catalogue and cross-reference data; its PartsManager catalogue is trade-account protected, so obtain approved access before using any data.
7. **eSpares / PartsCheck network** — investigate supplier onboarding and supported feeds rather than extracting protected catalogue pages.

## Data quality rules

- Keep supplier name, source URL, source part number, supplier cost, freight, permission evidence, and last checked time internal.
- Store make/model/engine/year/trim and OEM cross-reference only when supplied or verified.
- Treat stock as unknown until a supplier confirms it. A feed timestamp is not a guarantee of live stock.
- Keep offshore parts clearly labelled. Add currency, landed freight, duties/GST assumptions and delivery estimate before publishing a price.
- Deduplicate by supplier + part identity + vehicle application. Never merge different sides, connectors, plug types, revisions or trim variants just because titles look similar.
- Use generated Looters artwork as a placeholder when no reusable supplier image is available.

## Scale milestones

- 500 clean records: validate search, categories, deduplication and admin workflow.
- 1,500 records: expand across common Japanese, Korean, European and NZ-new vehicle applications.
- 5,000 records: introduce scheduled supplier refreshes and stale-stock handling.
- Beyond 5,000: paginate the public API and add indexed search rather than raising a single response limit indefinitely.

The current API accepts 5,000 public catalogue rows. The next scaling step after supplier feeds are connected is pagination and search indexing.
