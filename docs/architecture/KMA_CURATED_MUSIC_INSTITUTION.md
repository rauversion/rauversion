# KMA Music Platform: Curated Institution Architecture

## Product direction

KMA-Main is being adapted from its Rauversion foundation into an independent East African music institution: a public listening and discovery platform with an intentionally curated catalogue.

The platform balances three responsibilities:

1. **Preserve the past** — document East African musical heritage, beginning with deceased artists.
2. **Curate the present** — onboard living artists through public applications and editorial review.
3. **Shape the future** — create a trusted environment for emerging artists, listeners, communities and new music.

This is not an unrestricted self-service upload platform. Public access to listening and discovery does not imply unrestricted access to catalogue publishing.

## Product boundaries

- **KMA Music Platform:** listening, discovery, artist profiles, community and the curated catalogue.
- **KMA Distribution:** delivery of authorised releases to external digital service providers and distribution operations.
- **KMA Radio:** programming and broadcasting.
- **KMA Heritage:** research, documentation and preservation work.

These arms may share verified catalogue metadata and artist relationships, but they are distinct products and operational workflows.

## Core domain model

The existing Rauversion model treats a registered `User` as the owner of their music `Track`. KMA needs to support an artist record that exists before a living artist or representative has an account.

### 1. Artist profile

An artist profile must be able to exist independently of a login account.

It should support:
- Public identity: name, slug, biography, country/region, active/deceased status, dates where verified, genres and languages.
- Editorial content: portrait, gallery, career timeline, discography, credits, sources and curator notes.
- Catalogue classification: heritage, established, emerging; and profile visibility.
- Account relationship: unclaimed, claim pending, claimed/managed, disputed or archived.
- Optional links to one or more platform user accounts after verification.

A profile is not proof of ownership of recordings. It is the public identity and documented record for an artist.

### 2. Legacy profiles and family/estate claims

KMA editors can create and publish historical profiles without creating fake artist login accounts.

A family member, estate representative or other authorised party can submit a claim. A claim must capture:
- The artist profile being claimed.
- Claimant identity and contact details.
- Relationship to the artist and claimed authority.
- Supporting evidence and documents, stored privately.
- Review status, reviewer, decision, timestamps and internal notes.

A claim must never grant access automatically. KMA verifies the claimant and the scope of their authority before linking an account or granting management permissions. A family claim does not automatically establish ownership of every master, composition, photograph or other asset.

### 3. Artist applications

Public artist applications are separate from account registration and track uploads.

An application should collect artist identity, contact details, country, biography, music links or private demo files, catalogue information, rights/authority declarations and supporting material.

Suggested lifecycle:
- submitted
- under_review
- needs_information
- accepted
- declined
- withdrawn

Acceptance is an editorial decision. It should create or link an artist profile and initiate controlled onboarding; it should not silently publish submitted audio.

### 4. Curated catalogue and release clearance

A track or release must have an editorial/catalogue state independent of its audio-processing state.

Suggested publication lifecycle:
- draft / ingesting
- metadata_review
- rights_review
- approved
- published
- suspended
- withdrawn

Only approved and published catalogue items are publicly playable. Existing audio processing states (for example, pending/processed) remain technical states and must not be treated as editorial approval.

Each release/recording should be able to retain provenance and rights-clearance information: submitter, source, recording/label information, rights contacts, permissions, evidence references, territories, permitted uses, review decision and audit history.

Do not upload or stream protected recordings merely because a historical profile exists or a family claim has been submitted. Rights may be split among master owners, labels, publishers, composers, producers, performers and other parties.

## Access principles

- Visitors can browse and listen to public, approved catalogue items.
- Anyone may submit an artist application or a legacy-profile claim.
- Public users cannot directly publish tracks to the catalogue.
- Artist accounts are provisioned or enabled after approval and verification.
- Artists manage only their own approved profile and permitted catalogue assets.
- Verified family/estate representatives receive only the rights and profile permissions that KMA has confirmed.
- Editors/reviewers can assess applications, claims, metadata and rights evidence.
- Platform administrators control editorial policy, permissions, disputes and audit history.
- No payment, subscription or promotional spend guarantees acceptance or placement.

## How to adapt the existing Rauversion foundation

Retain and reuse where appropriate:
- Rails, PostgreSQL, Active Storage and existing audio processing.
- Track, playlist, album/release, player, listening, follow, comment and discovery foundations.
- Existing tenant-aware administration and role infrastructure, after validating its access boundaries.
- Existing artist profile and catalogue presentation components as implementation starting points.

Do not assume existing concepts are equivalent:
- A `User` is an account, not necessarily an artist identity.
- A processed track is not an approved release.
- A public/private track flag is not a rights-clearance workflow.
- An account's artist role is not editorial acceptance.
- A tenant membership is not proof of rights ownership.

The KMA catalogue must become the publication authority. Public discovery queries and playback endpoints must filter by the KMA publication decision, not only by the existing `private` flag.

## Recommended delivery sequence

### Phase 0 — Baseline and safety audit
Map routes, account creation, upload entry points, track serializers, playback/streaming endpoints, discovery queries, admin resource registry, tenant boundaries and tests. Identify every path that could expose an unapproved track.

### Phase 1 — Editorial catalogue foundation
Add first-class artist profiles independent of user accounts; artist applications; legacy claims; editorial review states; and an auditable rights-clearance record. Add admin workflows before opening public submission.

### Phase 2 — Public heritage experience
Build curated historical artist profiles, discographies and editorial collections. Profiles may be visible while recordings remain unavailable until cleared. Show accurate attribution and rights status without exposing private evidence.

### Phase 3 — Controlled artist onboarding
Publish the application form, review queue, acceptance workflow and invitation/account-linking process. Disable or redirect unrestricted public track publishing. Approved artists upload into a review queue.

### Phase 4 — Curated listening and community
Refit home, artist, album, playlist and discovery surfaces around heritage, current artists and emerging talent. Add fan/community capabilities without compromising moderation and rights controls.

### Phase 5 — Preservation and decentralised verification
After rights, storage and operational processes are mature, evaluate archival redundancy, content fingerprints, signed metadata and optional on-chain proofs. Store audio off-chain; never put copyrighted audio or personal claim documents on a public blockchain. IPFS content addressing alone is not a persistence guarantee: storage must be pinned/hosted and monitored.

## Non-negotiable engineering rules

1. Keep technical processing status separate from editorial publication status.
2. Enforce publication checks server-side in every discovery, serializer, embed, download and playback path.
3. Store sensitive claim and rights evidence privately with least-privilege access.
4. Record who changed an editorial or rights decision and when.
5. Never equate family relationship with authority over all intellectual property.
6. Do not seed the public catalogue with unlicensed audio. Historical profiles can be documented while permissions are pursued.
7. Preserve existing Rauversion functionality only where it supports the KMA product and passes the security and tenancy review.
8. Ship in small migrations and pull requests; do not replace the application wholesale.

## First implementation targets

- Inspect and map all track publication/playback paths before changing visibility behaviour.
- Add independent artist identity/profile records.
- Add artist application and legacy claim records with private evidence handling.
- Add editorial publication and rights-review controls to the admin.
- Add regression tests proving unapproved tracks cannot be discovered, embedded, downloaded or played publicly.
