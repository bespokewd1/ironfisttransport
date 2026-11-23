# December article SEO brief

Status: approved for December 1, 2026 at 09:00 Edmonton. The [collection entry](../../../src/content/blog/tailgate-vs-moffett-delivery.md) now uses the shared publication filter and is excluded from public builds before that time. The original [production-ready copy](tailgate-vs-moffett-delivery.production-ready.md) and [review draft](tailgate-vs-moffett-delivery.md) are retained for history. Remote CMS authentication and deployment scheduling still require activation. See [CMS setup](../../../docs/blog-cms.md) and [integration history](../runs/2026-11-23-december-blog-integration.md).

## Search intent and content difference

Help a contractor, supplier or receiver choose how palletized materials will be unloaded and moved to the agreed placement area when no dock or site forklift is available. The article explains tailgate, pallet jack and Moffett functions, then applies the distinction to hypothetical receiving situations.

November's article covers preparation, load/site information and an enquiry template. This article adds the missing equipment-selection question. It links to that existing checklist instead of repeating it.

## Keyword selection

- Primary query hypothesis: `tailgate vs Moffett delivery`. The draft title names both methods and the opening answers the comparison.
- Supporting phrase: `tailgate vs forklift delivery`. Covered through the explanation of platform lifting versus mobile forklift handling; no need to repeat the exact phrase unnaturally.
- Supporting phrase: `Moffett vs liftgate delivery`. The tailgate section explains alternate terminology.
- Supporting question: `pallet delivery without a forklift`. Both receiving options are discussed, so lack of a site forklift is not presented as automatically requiring a Moffett.
- Local supporting topic: `truck-mounted forklift delivery Edmonton`. Local context appears in the opening and closing, with the Moffett service page as the commercial destination.

The observed `power tailgate delivery Edmonton` service terminology helps explain local search intent. It is not a claim that Iron Fist provides tailgate service. Keep the broad commercial query `Moffett delivery Edmonton` focused on the existing service page.

No measured search volume, organic difficulty, paid competition or CPC is available for these phrases. Public search results and a Canadian supplier's documented customer confusion support the terminology and useful angle, not demand estimates. GSC is too new to supply a historical November baseline. Do not label this a high-volume or low-competition target.

## Proposed publication metadata

- H1: Tailgate or Moffett delivery? Choosing how your pallets will be unloaded
- SEO title field: Tailgate vs Moffett delivery
- Full title through the current template: Tailgate vs Moffett delivery | Iron Fist Transport Ltd.
- Meta description: Tailgate or Moffett delivery? Compare unloading and pallet placement options before arranging your Edmonton material delivery.
- Proposed slug: `tailgate-vs-moffett-delivery`
- Author: Iron Fist Transport
- Publication date: unset, to be assigned when publication is authorized. December is the requested publication month, not a schedule already created.
- Featured status: no change to the existing featured article proposed.

## Photography and internal links

Use the client's existing photograph at `src/assets/images/gallery/trucks/moffeti.webp` as the proposed cover. Visually inspected: red forklift with raised mast beside a flatbed trailer on pavement outside industrial buildings. No location or operating-capacity claim is inferred from the photo.

Suggested alt text: Red MOFFETT forklift beside a flatbed trailer on pavement outside industrial buildings.

If the article is later placed directly in `src/content/blog/`, its image field would be `../../assets/images/gallery/trucks/moffeti.webp`, using the current image-helper convention. The current review file deliberately has no production frontmatter or date.

The body links to November's article and the Moffett quote section. Source pages and the `quote` anchor exist locally; deployed availability should be checked at publication. The shared article template already supplies the hero, article contents, contact section and BlogPosting metadata. No new structured-data type or bespoke layout is needed.

## Sources and publication boundary

Five source links sit near the claims they support: Hiab liftgates, Acti-Sol equipment distinctions, Hiab mobile forklift distribution, Global Industrial's model-specific surface requirement and Liftow's specialized rough-ground pallet truck.

Research and claim details are in [the topic research](../runs/2026-11-23-december-replacement-topic.md). Editorial findings and final checks are in [the draft run record](../runs/2026-11-23-december-draft-review.md).

The draft is stored outside `src/content/blog`. That collection currently has no publication-state field and both article routes and listings use every entry. Adding `draft: true` would not protect an article from publication. Do not move this file into the collection until publication is authorized or real draft filtering is implemented.
