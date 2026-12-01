import type { Metadata } from "next";
import { pageMetadata, PAGE_META } from "@/lib/metadata";
import HomePageContent from "./HomePageContent";
import {
  getMergedSite,
  getMergedHomePage,
  getMergedServices,
  getMergedTestimonials,
  getMergedPortfolioItems,
  getMergedAboutPage,
} from "@/lib/sanity.queries";
import { getText } from "@/lib/text";
import { pickText } from "@/lib/cta";

export const metadata: Metadata = pageMetadata(PAGE_META.home);


export default async function HomePage() {
  const [site, home, services, testimonials, portfolioItems, about, siteText] =
    await Promise.all([
      getMergedSite(),
      getMergedHomePage(),
      getMergedServices(),
      getMergedTestimonials(),
      getMergedPortfolioItems(),
      getMergedAboutPage(),
      getText("site"),
    ]);

  return (
    <HomePageContent
      siteText={pickText(siteText, "home", "pill", "reviews", "insta", "banner", "cta")}
      data={{
        site: {
          name: site.name,
          tagline: site.tagline,
          subTagline: site.subTagline,
          bookingNote: site.bookingNote,
          limitedMode: site.limitedMode,
          waitlistServices: site.waitlistServices,
          reopensLabel: site.reopensLabel,
          limitedNote: site.limitedNote,
          statusMessage: site.statusMessage,
          statusHidden: site.statusHidden,
          googleBusinessUrl: site.googleBusinessUrl ?? "",
          googleReviewUrl: site.googleReviewUrl ?? "",
        },
        heroImage: home.heroImage,
        trustStats: home.trustStats,
        services,
        portfolioItems,
        bio: {
          paragraph1: about.paragraph1,
          paragraph2: about.paragraph2,
          pullQuote: about.pullQuote,
        },
        aboutSecondaryImage: about.secondaryImage,
        instagram: {
          posts: site.instagramPosts ?? [],
          handle: site.instagram,
          profileUrl: site.instagramUrl,
        },
        testimonials,
        text: {
          heroSectionLabel: home.heroSectionLabel,
          heroCredentialText: home.heroCredentialText,
          servicesLabel: home.servicesLabel,
          servicesHeading: home.servicesHeading,
          portfolioLabel: home.portfolioLabel,
          portfolioHeading: home.portfolioHeading,
          aboutTeaserLabel: home.aboutTeaserLabel,
          testimonialsLabel: home.testimonialsLabel,
          testimonialsHeading: home.testimonialsHeading,
          processLabel: home.processLabel,
          processHeading: home.processHeading,
          processCTA: home.processCTA,
          processSteps: home.processSteps,
          ctaHeadline: home.ctaHeadline,
          ctaSubhead: home.ctaSubhead,
          ctaButton: home.ctaButton,
        },
      }}
    />
  );
}
