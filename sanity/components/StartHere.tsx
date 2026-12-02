import { Box, Card, Heading, Stack, Text } from "@sanity/ui";
import { StillToFill } from "./StillToFill";

const SECTIONS: { title: string; items: [string, string][] }[] = [
  {
    title: "The easy way: Edit on the page",
    items: [
      ["Change any words you can see", "Open Edit on the page (top left of the Studio). It shows the site. Hover over any words and they get an outline; click them and the box that holds them opens beside the page. Type, watch the page change, then press Publish."],
      ["Change a photo", "In Edit on the page, photos work like words: hover over one and it gets an outline; click it and its photo box opens beside the page. Upload the new photo (or pick one you've used before), then press Publish. Where words sit on top of a photo, or on the Portfolio page, pick the document from Documents on this page instead."],
      ["Go to another page", "Click the site's own links inside Edit on the page, or type the address at the top of it."],
    ],
  },
  {
    title: "Everyday changes",
    items: [
      ["What the gold box on the home page says", "Site Settings, first tab (What you're taking on): write the box in your own words, or hide it. Your words also show at the top of the contact page."],
      ["Taking bridal work or not", "Site Settings, same tab: switch the waitlist on or off, pick which services are on it (Bridal, Bridal party, and so on), and set when they reopen (for example \"early 2027\"). Every button and message on the site follows it."],
      ["Taking a break from everything", "Site Settings, same tab: turn off Taking new clients at all, and say so in the gold box. The contact form becomes a waitlist."],
      ["Prices and what each service includes", "Services: one entry per service, with its price range, the note under it and the list under \"What I do\"."],
      ["Photos of your work", "Portfolio Photos: add a before and after, a caption and a category."],
      ["Reviews", "Testimonials. Add the dress designer, the work and the month if you can: it makes them far more believable. Once Site Settings has your Google links, \"Read reviews on Google\" and \"Leave a review\" appear under them."],
      ["After a finished garment", "Care Cards: fill in the garment and what you did, press Draft care notes, then Print the card."],
    ],
  },
  {
    title: "Words on the pages",
    items: [
      ["Page headings and paragraphs", "Home Page, About Page, Services Page, Contact Page, Portfolio Page."],
      ["Buttons, labels and small print", "Words around the site, then Site-wide words."],
      ["The contact form and the emails clients get", "Words around the site, then Contact form & emails."],
      ["The guides' tools (dates, fitting bag, bustle and hem drawings)", "Words around the site, then Guides & tools. The guides' own writing is under Guides."],
      ["Questions and answers", "FAQ."],
    ],
  },
  {
    title: "Good to know",
    items: [
      ["Nothing changes until you press Publish", "Drafts are private. Once published, the site updates within a minute or two."],
      ["Leaving a field empty is safe", "In Words around the site, an empty field goes back to the original wording, which is shown under each box."],
      ["Words in {curly brackets}", "The site fills these in, like {reopens} becoming \"early 2027\". Keep them as they are; the Studio warns you if one goes missing."],
      ["House style", "No em dashes, no phone number, and no promise of how fast you'll reply. The Studio warns about em dashes in the wording fields."],
    ],
  },
];

/** The first thing Grace sees in the Studio: where everything lives. */
export function StartHere() {
  return (
    <Box padding={4} style={{ maxWidth: 760 }}>
      <Stack gap={5}>
        <Stack gap={3}>
          <Heading size={3}>Start here</Heading>
          <Text muted>Where to change each part of the site.</Text>
        </Stack>
        <StillToFill />
        {SECTIONS.map((section) => (
          <Stack key={section.title} gap={3}>
            <Heading as="h2" size={1}>
              {section.title}
            </Heading>
            {section.items.map(([what, where]) => (
              <Card key={what} padding={3} radius={2} border>
                <Stack gap={2}>
                  <Text weight="semibold">{what}</Text>
                  <Text size={1} muted>
                    {where}
                  </Text>
                </Stack>
              </Card>
            ))}
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}
