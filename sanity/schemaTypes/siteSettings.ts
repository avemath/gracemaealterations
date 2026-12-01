import { defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  // Only one of these should exist (singleton)
  // Tabs along the top, so the everyday switch (what you're taking on) is the
  // first thing you see and the one-time setup sits out of the way.
  groups: [
    { name: "availability", title: "What you're taking on", default: true },
    { name: "business", title: "Business details" },
    { name: "home", title: "Home page extras" },
    { name: "search", title: "Search & sharing" },
  ],
  fields: [
    // ── What you're taking on ───────────────────────────────────────────────
    defineField({
      name: "statusMessage",
      title: "The gold box on the home page",
      group: "availability",
      description:
        "Write exactly what the box at the top of the home page should say, in your own words. For example: \"Home with my new baby for now. Taking small tailoring jobs; bridal reopens spring 2027.\" It also shows in the banner at the top of the contact page. Leave it empty and the site writes it for you from the switches below.",
      type: "text",
      rows: 2,
      validation: (rule) => rule.max(160).warning("Keep it to a sentence or two so it fits the box."),
    }),
    defineField({
      name: "statusHidden",
      title: "Hide the gold box",
      group: "availability",
      description: "Turn on to show no availability box at all.",
      type: "boolean",
      initialValue: false,
    }),
    defineField({ name: "ownerName", group: "business", title: "Your Name", type: "string", initialValue: "Grace Mae" }),
    defineField({ name: "businessName", group: "business", title: "Business Name", type: "string", initialValue: "Grace Mae Alterations" }),
    defineField({ name: "tagline", group: "home", title: "Tagline (hero headline)", type: "string", initialValue: "Sewn with precision." }),
    defineField({ name: "subTagline", group: "home", title: "Sub-tagline (below headline)", type: "string", initialValue: "Every stitch tailored to you, and only you." }),
    defineField({ name: "email", group: "business", title: "Contact Email", type: "string", initialValue: "inquiries@gracemaealterations.com" }),
    defineField({ name: "instagram", group: "business", title: "Instagram Handle (e.g. @gracemae)", type: "string", initialValue: "@gracemaealterations" }),
    defineField({ name: "instagramUrl", group: "business", title: "Instagram Full URL", type: "url", initialValue: "https://instagram.com/gracemaealterations" }),
    defineField({
      name: "googleBusinessUrl",
      group: "business",
      title: "Google Business Profile link",
      description:
        "The share link for your profile on Google (on your profile, Share, then Copy link). Tells Google the website and the profile are the same business.",
      type: "url",
    }),
    defineField({
      name: "googleReviewUrl",
      group: "business",
      title: "Google review link",
      description:
        "On your Google Business Profile, choose Ask for reviews and copy the link. Once it's here, a Leave a Google review link appears in the footer and on care cards.",
      type: "url",
    }),
    defineField({ name: "location", group: "business", title: "Location (e.g. Pittsburgh, PA)", type: "string", initialValue: "Pittsburgh, PA" }),
    defineField({ name: "availability", group: "business", title: "Availability line on the contact page (under your location)", type: "string", initialValue: "Available by Appointment" }),
    defineField({ name: "responseTime", group: "business", title: "Response Time Note", type: "string", initialValue: "I read every message myself and reply as soon as I can." }),
    defineField({
      name: "bookingNote",
      group: "availability",
      title: "Gold box wording when everything is open",
      description: "Used only when the gold box above is empty and nothing is on a waitlist.",
      type: "string",
      initialValue: "Now scheduling Spring & Summer 2026 consultations",
    }),
    defineField({
      name: "metaDescription",
      group: "search",
      title: "SEO Meta Description",
      type: "text",
      rows: 3,
      initialValue:
        "Expert bridal and clothing alterations in Pittsburgh, PA. Grace Mae offers precision tailoring, wedding dress alterations, and custom work by appointment. Honest timelines. Exceptional craft.",
    }),
    defineField({
      name: "isAcceptingClients",
      group: "availability",
      title: "Taking new clients at all?",
      description: "Turn off to put every service on a waitlist (for example while you're on a break). To pause only some services, leave this on and use the switch below.",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "instagramPosts",
      group: "home",
      title: "Instagram row (home page)",
      description: "Curated posts. Images are uploaded here; nothing is embedded from Instagram.",
      type: "array",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "image",
              title: "Image",
              type: "image",
              options: { hotspot: true },
            },
            { name: "permalink", title: "Post URL", type: "url" },
            { name: "alt", title: "Alt text", type: "string" },
          ],
          preview: { select: { title: "alt", media: "image" } },
        },
      ],
    }),
    defineField({
      name: "trustItems",
      group: "home",
      title: "Trust strip (home page)",
      description: "Short credential lines shown under the hero.",
      type: "array",
      of: [{ type: "string" }],
    }),
    // ── Limited availability (per service) ──────────────────────────────────
    defineField({
      name: "limitedMode",
      group: "availability",
      title: "Some services on a waitlist",
      description: "On when you're open for some services but not others. The switch above stays on; only the services listed below go to a waitlist.",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "waitlistServices",
      group: "availability",
      title: "Services on waitlist",
      description: "These services show a waitlist notice and switch the contact form into waitlist mode. Everything else books normally.",
      type: "array",
      of: [{ type: "string" }],
      options: {
        list: [
          { title: "Bridal", value: "bridal" },
          { title: "Bridal party", value: "party" },
          { title: "Everyday Tailoring", value: "tailoring" },
          { title: "Custom & Repairs", value: "custom" },
        ],
      },
    }),
    defineField({
      name: "reopensLabel",
      group: "availability",
      title: "When waitlisted services reopen, e.g. early 2027",
      type: "string",
    }),
    defineField({
      name: "limitedNote",
      group: "availability",
      title: "Longer availability note",
      description: "A sentence or two for screen readers and the contact page banner while some services are on a waitlist. The gold box above wins when it's filled in.",
      type: "string",
    }),
    defineField({
      name: "phone",
      group: "business",
      title: "Business Phone / Text Number",
      description: "Optional. Displayed on the contact page as a call-or-text option.",
      type: "string",
    }),
  ],
  preview: { select: { title: "businessName" } },
});
