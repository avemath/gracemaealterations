/**
 * "Still to fill in" on the Studio's Start here page: optional things the
 * site hides until Grace adds them. Each item goes away once its field is
 * filled in and published.
 */

export const STILL_TO_FILL_QUERY = `{
  "servicesPage": *[_id == "servicesPage"][0]{ _id, _type, "hasHero": defined(heroImage.asset) },
  "aboutPage": *[_id == "aboutPage"][0]{
    _id, _type,
    "hasSecondary": defined(secondaryImage.asset),
    "secondaryWidth": secondaryImage.asset->metadata.dimensions.width,
    "fittingPhotos": count(fittingPhotos[defined(asset)])
  },
  "siteSettings": *[_id == "siteSettings"][0]{
    _id, _type,
    "instagramPhotos": count(instagramPosts[defined(image.asset)]),
    googleBusinessUrl, googleReviewUrl
  },
  "bridal": *[_type == "service" && slug.current == "bridal" && !(_id in path("drafts.**"))][0]{ _id, _type, "gowns": count(worksWith) }
}`;

/** The documents STILL_TO_FILL_QUERY reads; any change to them refreshes the list. */
export const STILL_TO_FILL_IDS = ["servicesPage", "aboutPage", "siteSettings"];

interface Doc { _id: string; _type: string }
export interface StillToFillData {
  servicesPage?: (Doc & { hasHero?: boolean }) | null;
  aboutPage?: (Doc & { hasSecondary?: boolean; secondaryWidth?: number | null; fittingPhotos?: number | null }) | null;
  siteSettings?: (Doc & { instagramPhotos?: number | null; googleBusinessUrl?: string | null; googleReviewUrl?: string | null }) | null;
  bridal?: (Doc & { gowns?: number | null }) | null;
}

export interface StillToFillItem {
  key: string;
  title: string;
  why: string;
  /** Where the field lives, for an edit link straight to it. */
  id: string;
  type: string;
  path: string;
}

/** Below this the About page's second photo looks soft on large screens. */
export const SHARP_WIDTH = 1200;

export function stillToFill(data: StillToFillData): StillToFillItem[] {
  const items: StillToFillItem[] = [];
  const { servicesPage: services, aboutPage: about, siteSettings: site, bridal } = data;

  if (services && !services.hasHero) {
    items.push({ key: "servicesHero", title: "Services page header photo", why: "The wide photo at the top of the services page.", id: services._id, type: services._type, path: "heroImage" });
  }
  if (about && !about.hasSecondary) {
    items.push({ key: "aboutSecondary", title: "About page second photo", why: "The photo beside your story on the About page.", id: about._id, type: about._type, path: "secondaryImage" });
  } else if (about && typeof about.secondaryWidth === "number" && about.secondaryWidth < SHARP_WIDTH) {
    items.push({
      key: "aboutSecondarySharper",
      title: "A sharper About page second photo",
      why: `The one there now is ${about.secondaryWidth} pixels wide, so it looks soft on big screens. One at least ${SHARP_WIDTH} wide will be crisp.`,
      id: about._id, type: about._type, path: "secondaryImage",
    });
  }
  if (site && !site.instagramPhotos) {
    items.push({ key: "instagram", title: "Instagram row photos", why: "A row of your recent posts near the bottom of the home page.", id: site._id, type: site._type, path: "instagramPosts" });
  }
  if (about && !about.fittingPhotos) {
    items.push({ key: "fitting", title: "Where fittings happen photos", why: "One to three photos of the room on the About page. The section stays hidden until there is one.", id: about._id, type: about._type, path: "fittingPhotos" });
  }
  if (bridal && !bridal.gowns) {
    items.push({ key: "gowns", title: "Gowns I've worked on", why: "Designers and brands you've altered, shown under Bridal Alterations.", id: bridal._id, type: bridal._type, path: "worksWith" });
  }
  if (site && !site.googleBusinessUrl?.trim()) {
    items.push({ key: "googleBusiness", title: "Google Business Profile link", why: "Adds \"Read reviews on Google\" under the testimonials and links the site to your profile.", id: site._id, type: site._type, path: "googleBusinessUrl" });
  }
  if (site && !site.googleReviewUrl?.trim()) {
    items.push({ key: "googleReview", title: "Google review link", why: "Adds \"Leave a review\" under the testimonials and in the footer.", id: site._id, type: site._type, path: "googleReviewUrl" });
  }
  return items;
}
