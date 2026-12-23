# How to research a family with gedcheck

The method behind a gedcheck family repository: how to prove a link, how to file a record, how
to write a page, and where to look. It was learned on real lines (Norwegian farms, Swedish
parishes, English collieries, Greek islands, American cities) and is written for anyone doing
the work, a person or an AI agent. FORMAT.md says where each file goes, EVIDENCE.md defines the
labels, and GEDCOM.md the tags.

## 1. The method

### Proof
- Work to the **Genealogical Proof Standard** (Board for Certification of Genealogists,
  *Genealogy Standards*, 2nd ed.): reasonably exhaustive research, complete citations, analysis
  and correlation, resolved conflicts, and a written conclusion.
- Classify as *Evidence Explained* (Mills, 4th ed.) does: each **source** is original,
  derivative or authored; each piece of **information** is primary, secondary or undetermined;
  each piece of **evidence** is direct, indirect or negative.
- Original records first: registers, censuses, deeds, probate, court books, passenger lists,
  newspapers of the day. Indexes find records; they are not the record.
- Compiled trees (Geni, Ancestry and MyHeritage trees, WikiTree, Find a Grave memorial text)
  are **leads only**. They are never cited on the site. Chase the records they cite.
- Authored works (county histories, bygdebøker, family books) never lift a link above
  traditional on their own, however detailed.

### Labels
Every parent link in the tree carries one (EVIDENCE.md):

| Label | When |
|---|---|
| proven | An original record states the relationship (a baptism naming the father, a census "son", a death certificate naming the mother) and nothing unresolved contradicts it |
| supported | Several independent records agree, none states it |
| traditional | Only a compiled or authored source, or family memory, says so |
| open | In the tree, but nothing yet backs it |

- **Add with a label.** When records point to a person but do not prove the link, add them as
  supported or open, with a note saying what the records show. Do not leave good leads sitting
  in notes.
- **Change a parent on concrete proof.** When an original record names a different parent,
  change the link, keep the old person in the tree, and say on the page what changed and why.
  A name match, an index or a compiled book is not concrete proof.
- **Merge clear duplicates** when a record shows two entries are one person: keep the entry
  with more sourced facts, carry the other's names as alternates, repoint every family link, and
  log the merge.
- **Cut the old and unsourced.** Anyone born before about 1700 with no cited record and no
  cited scholarly article is removed, with everyone reachable only through them. Imported trees
  are full of invented medieval pedigrees, and showing them, even as open, misleads. Log every
  cut in a file so it can be restored.
- **Call out errors.** When published genealogies repeat a wrong link, the page says so, where
  it came from and why it fails, citing the books as claims, never as proof.

### Breadth before depth
- Make a **gap list** first: walk the ancestor numbers (father 2n, mother 2n+1) out four to six
  generations and list every parent link that is missing, open, traditional or supported. Close
  the nearest generations first. Deep dives on one line come second.
- Before searching for anyone, **read what is already filed** for them (their page, their
  research file, the search log), so no search is repeated.
- **Sweep every record type** the place and period kept, not only church books and censuses:
  court books, deeds and mortgage books, probate, tax and land rolls, military rolls, emigration
  lists, newspapers, directories. Keep a record-types-by-region list per family (section 7) and
  pick the unsearched types when a line stalls.
- **Follow other researchers' trails**: find what others published (books, journals, forum
  threads, other trees) and read the originals they cite.
- **Everyone in a record counts**: godparents, witnesses, neighbours, servants and next of kin
  go into the family's FAN notes (friends, associates, neighbours); they are how a stuck line
  moves.
- **Log every search**, negatives included, with the source, years, names searched and result
  (`research/searches.md`, `research/log.md`). A negative search is evidence.

## 2. Filing a record

- **One record, one folder** in `records/`: the image(s), `transcription.md` and, for anything
  not in English, `translation.md`. A multi-page or multi-issue source keeps one folder per page
  or issue, each with its own transcription.
- **The original file, whole.** Use the archive's own download (Ancestry "Save to your
  computer", FamilySearch download, archive PDFs, archive.org page images, IIIF full-size
  links). Never a screenshot of a website: no toolbars, highlights, record bands, cursors or
  dimmed panels. When no download exists, crop to the record alone and check the crop.
- **The whole page beats a crop.** When a whole-page image arrives, it replaces the earlier
  crop. A source page must never open mid-article. Keep a crop only as a close-up placed after
  the whole page.
- **Fingerprint and cite**: record each file's sha256 and its id at the archive (image id,
  ark, item and page, handle) in `records/index.csv`, with who shared it and whether it may be
  shown. Respect each repository's terms.
- **Transcribe in full**: the whole article, notice or entry block visible in the image,
  including the parts not about the family, in the original spelling and script. Mark
  `[illegible]` and `[word?]`; say where an image is cut off. No titles or descriptions inside
  the transcription; translator notes start with "Notes:". Add "Transcribed from the image,
  YYYY-MM-DD; not yet checked by a second reader." until someone checks it.
- **Translate in full**: names and places as written, uncertain readings kept. The translation
  says who made it (for an AI translation: "Translation by Claude."), the one place a tool is
  named.
- **Read the record for everything**: dated events into the person's timeline, other people
  into the FAN notes, details worth telling into stories, and anything a family member would
  want to see into the finds list.

## 3. Writing the pages

- **Every sentence that states a fact cites its record**, right after it. Vivid details quote
  the record's words.
- **Tell it in date order.** A story or summary never jumps backwards in time; an older record
  cited as evidence is fine.
- **Explain surprising moves**: when a record puts someone somewhere unexpected, give the dates
  around it and a labelled guess ("probably for work"), never presented as fact.
- **Separate proof from background.** History around a life is welcome, cited only to sources
  someone has read (official records, period newspapers, scholarly books), never Wikipedia.
- **Traditions are cited and labelled** as tradition, with where they were printed. They never
  prove a fact.
- **No workflow on the site**: no agents, finding numbers, issue numbers, requests, chats,
  "not yet seen" or "to be identified". Write a reference work for a reader who knows nothing
  of how it was made. `gedcheck check-site` enforces part of this.
- Plain, factual prose: no slogans, no filler, no em-dashes.

## 4. Privacy and conduct

- **Living people** (born in the last 100 years with no death record) show as "Living": no
  name, dates, places or facts. Nobody's address appears anywhere. Published records (obituaries,
  censuses) are shown whole as images, with living people's names taken out of the transcription. The build refuses a
  page that breaks it.
- **What the family tells you in passing stays in the research notes** unless they ask for it
  on the site. Recorded corrections and confirmations get a recollection source.
- **DNA match lists name living people**: research notes only, never the site. Sharing raw data
  is the tester's decision.
- **No outreach without the family**: nobody is emailed, messaged or posted to on the family's
  behalf. At a true dead end, draft the letter (to the archive, parish, clerk or town hall) for
  the family to read and send: short, warm, says plainly it is family history and that they may
  not hold it, offers to pay, thanks them. For records only a descendant may request, the letter
  is written in the descendant's voice. Letters to offices abroad go in the office's language
  with English below, ending with an apology for the translation.
- **Never pay, never submit forms, never sign in for someone.** List paid orders and
  certificates for the family to decide.
- **Collaborative trees** (FamilySearch, Geni): record findings in your own tree first; edit a
  shared tree only when a finding is settled and the family approves that edit, with a source or
  reason statement. Never merge, detach or delete there without asking.
- **AI use** follows the Coalition for Responsible AI in Genealogy's principles: verify every
  AI-produced statement against the records before it reaches the tree or the site, and keep
  living people's data out of tools beyond what the work needs.

## 5. Finding records efficiently

Site behaviour changes; these held in late 2026.

### General
- **Stop at every login page and "verify you're human" check** (Cloudflare "Just a moment...",
  hCaptcha). A person signs in or clicks; an agent never does. Note it as blocked and move on.
- **Go slowly on full-size downloads.** Fast runs trip captchas and rate limits (Riksarkivet,
  Newspapers.com, Findmypast). One page at a time, with pauses.
- **Shared subscriptions have shared limits.** On one account, every searcher draws on the same
  daily view or download allowance; budget it per searcher.
- **Full-text first, images second.** Search OCR text to find the page, then read and quote the
  image, never the OCR.
- **Same collection, other host.** A collection locked or signed out on one site (FamilySearch)
  is often open on another (Ancestry, archive.org, the archive itself).

### Ancestry (subscription)
- Search URL: `https://www.ancestry.com/search/collections/{id}/?name=First_Last&birth=YYYY&father=First_Last&mother=First_Last&spouse=First_Last`.
  The residence filter misfires; search by parents or spouse.
- Open an image at `/imageviewer/collections/{id}/images/{imageid}` **without `pId`**, or a
  coloured band highlights the record.
- "Save to your computer" gives the original as `{imageid}.jpg`. Neighbouring pages (backs of
  cards, the rest of a file) are the next image numbers; the filmstrip number is not the file
  number.
- Never save anything to a member tree.

### FamilySearch (free, sign-in for images)
- Downloads give the original. Many films are viewable only at a FamilySearch centre or
  affiliate library; list those for a visit.
- Catalogue (DGS and film numbers) tells you what exists even when images are locked.

### Newspapers
- **Newspapers.com**: Print or Download, Entire Page, Save as JPG gives the clean page; crop the
  article from it. Clear the search term first so nothing is highlighted. Downloads are rate
  limited per account.
- **Chronicling America**, **Fultonhistory**, state newspaper hubs (free): full-text OCR.
- **Greek newspapers**: the Hellenic Parliament Library's digital newspapers
  (digitallibrary.parliament.gr) are free with OCR, 1830s onward; search every spelling
  (for an invented name: Καραλής, Καραλλής, Γκαραλής, and the polytonic accents) and read the page image.
  The National Library's efimeris.nlg.gr serves pages as PDFs.

### Archives with free images
- **Digitalarkivet (Norway)**: no login. `goto.digitalarkivet.no/{id}` redirects to the source
  page; the full original is
  `https://nye.digitalarkivet.no/api/media-file/image/{uuid}/full/max/0/default.jpg`.
  A viewer page `media.digitalarkivet.no/view/N/M` contains its scan's URN.
- **Riksarkivet (Sweden)**: "Ladda ner", then "Hela bilden" gives the full original (real
  clicks; script clicks do not start it). A-series images also come from
  `https://lbiiif.riksarkivet.se/arkis!{id}/full/max/0/default.jpg`. Captcha after fast runs.
- **Internet Archive**: full text at `https://archive.org/download/{id}/{id}_djvu.txt`; a page
  image at `https://archive.org/download/{id}/page/{n}.jpg`. Good for county histories,
  yearbooks, city clerk index books and journals.
- **FRASER (St. Louis Fed)**: `/metadata.php?type=item&id={id}&json=1` lists each item's PDF
  and text files; download large PDFs with a command-line tool.
- **Greek government gazette (ΦΕΚ)**: the National Printing Office API
  (`api.et.gr/apiFEK/{issue}/{year}/{n}/pdf`) returns any issue free. Older issues are
  polytonic; OCR with Tesseract's `grc+ell` models finds names across a whole year's issues.
- **Lost databases**: the Wayback Machine often holds archived record pages of research
  databases that are now offline (for example a Greek island's male registers); fetch the
  archived pages and search them.
- **HathiTrust** blocks heavy traffic; use the same book on archive.org or Google Books, one
  page at a time.

### Indexes and data
- **FreeBMD** (England and Wales civil registration): limit searches to districts, or the tab
  freezes. Entries on the same GRO page pair marriages. The GRO index adds the mother's maiden
  name for births.
- **Reclaim the Records** (archive.org): New York City and State vital-record indexes as CSV
  files. Download and search them locally.
- **Ellis Island** (Statue of Liberty-Ellis Island Foundation): passenger lists 1892-1957;
  open the manifest image, both pages (the right page has next of kin and destination).
- **US National Archives**: the 1950 census site; the catalogue for A-files and naturalisations.
- **BLM General Land Office** (glorecords.blm.gov): federal land patents.

## 6. Working with a research crew

The method scales to several sessions at once: browser researchers who search and file, and one
repository session that checks, edits the tree, builds and publishes.

- **One owner per branch.** Split the gap list by branch (everyone above a chosen ancestor) so
  no two researchers touch the same person or file.
- **A handoff inbox.** Each finding is one Markdown file with its images, prefixed with the
  researcher's number range: question, what was searched (URL, terms, language), what was found
  (citation, image id, sha256, full transcription and translation), negatives, label, and
  "Story to-dos". The repository session files it and moves it to `done/`.
- **Briefs repeat the rules** every time: labels, clean originals, transcribe in full, living
  people, no outreach or purchases, stop at logins. Number each instruction and say what it
  replaces, so crossed messages cannot be acted on out of order.
- **One browser, few tabs.** Each researcher keeps two or three tabs of its own and closes them
  when done; never touch another's tabs.
- **Run only when there is work.** The crew stays idle until the family says there is a job;
  the coordinator keeps the queue ready.

## 7. Record types by region

What each place kept, beyond church books and censuses. Mark each "in use" or "not yet" per
branch in the family's own list.

| Region | Record types worth sweeping | Where |
|---|---|---|
| Norway | Church books (baptisms, churchings, confirmations, marriages, burials, moving lists); censuses 1664-1910; court books (tingbøker, with allodial cases reciting inheritance over generations); probate (skifter); mortgage and deed books (pantebøker, panteregistre); matrikkel and tax rolls; military rolls (legdsruller); emigration protocols | Digitalarkivet (free); bygdebøker at nb.no as leads |
| Sweden | Household examination rolls (husförhörslängder); births, marriages, deaths, moving lists; probate inventories (bouppteckningar); court books (domböcker); tax rolls (mantalslängder); muster rolls; land surveys | Riksarkivet (free); ArkivDigital (paid); Lantmäteriet |
| Germany and Prussia | Church books; civil registers after 1874 (Baden from 1810); emigration indexes; Hamburg and Bremen lists | FamilySearch, Archion (paid), Polish state archives for Posen, state archives online |
| England and Wales | Parish registers and bishop's transcripts; census 1841-1921; civil registration indexes from 1837; wills and probate calendar; settlement and bastardy papers; newspapers | FreeBMD, FreeREG, FreeCEN, FamilySearch, Findmypast (paid), GRO certificates (paid), county record offices |
| Greece | Male registers (μητρώα αρρένων); municipal rolls (δημοτολόγια); civil registry (ληξιαρχείο, births, marriages, deaths from 1925 on); electoral rolls; church books; notarial deeds and dowry contracts; government gazette (ΦΕΚ); newspapers | Town halls and General State Archives (ΓΑΚ) by letter; Parliament Library newspapers; ΦΕΚ API; MyHeritage male registers (paid) |
| United States | Federal and state censuses; county vital records; church records; naturalisation; passenger lists; land and deeds; probate and wills; newspapers; military (draft cards, pensions, service records); city directories; cemetery records; Social Security applications (SS-5) | FamilySearch, Ancestry, NARA, state archives, county clerks, Chronicling America |

Greek naming custom helps across the Greek line: a man's middle name is usually his father's
first name, and a first son is usually named for his paternal grandfather.
