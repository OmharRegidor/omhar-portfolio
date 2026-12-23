import { ProjectsSchema, type Project } from "./schemas";

// Order matters: first 4 surface on the homepage "Recent Projects" section.
// /projects renders the full list. Cards link directly to the project URL.
const data: Project[] = [
  {
    slug: "noesis",
    name: "Noesis",
    blurb:
      "Omhar's own trading journal with a trading bot. A calendar of daily wins and losses, analytics, a coach and market data. Sign-in required.",
    url: "https://noesis-journal.vercel.app",
  },
  {
    slug: "tidewell",
    name: "Tidewell",
    blurb:
      "Omhar's own demo of a 3D online shop for handmade ceramics. One mug is shaped, glazed, fired and taken apart as you scroll. Nothing is sold.",
    url: "https://tidewell-store-eight.vercel.app",
  },
  {
    slug: "video-generator",
    name: "Video Generator",
    blurb:
      "Web app that turns a script and a voiceover into a finished 1080p documentary. AI plans the scenes, finds the pictures, makes the cuts and mixes the sound. Sign-in required.",
    url: "https://v2202610431966533958.ultrasrv.de/",
  },
  {
    slug: "agad",
    name: "Agad",
    blurb:
      "Startup application that watches onlinejobs.ph for new jobs, writes a ready-to-paste application with AI, and sends it to the user's own Gmail so they can apply first.",
    url: "https://applyfirst.tail1fc6ab.ts.net/",
  },
  {
    slug: "creator-finder",
    name: "Creator Finder",
    blurb:
      "Invite-only web app for finding affordable UGC creators by country, tier, rate and follower count, nano and micro tier first. Sign-in required.",
    url: "https://comfit-creator-finder.vercel.app/login",
  },
  {
    slug: "binukbok-viewpoint",
    name: "Resort Booking Site",
    blurb:
      "Full-stack resort booking site + admin dashboard featuring an AI assistant that answers live availability and guest-arrival questions from the database. Online reservations, availability calendar, and QR-code check-in.",
    url: "https://binukbok-viewpoint.vercel.app",
  },
  {
    slug: "noxa-loyalty",
    name: "Noxa Loyalty",
    blurb:
      "Customer loyalty rewards platform — web app plus iOS (App Store) and Android apps for end customers to track points and redeem rewards.",
    url: "https://www.noxaloyalty.com/",
  },
  {
    slug: "sweetblooms",
    name: "Flower Shop Store and POS",
    blurb:
      "Online store for a flower and gift shop, with an internal sales/inventory system and POS that tracks operations and prevents leaks.",
    url: "https://www.sweetblooms.ph/",
  },
  {
    slug: "jaza-media",
    name: "Media Agency Site",
    blurb: "Website for a creative and marketing agency that helps businesses scale their operations and revenue.",
    url: "https://www.jazamedia.com/",
  },
  {
    slug: "crisia-va",
    name: "VA Portfolio Site",
    blurb: "Portfolio site for a virtual assistant who supports founders, creators, and small businesses.",
    url: "https://crisia-va-portfolio.vercel.app/",
  },
  {
    slug: "hera-bathroom",
    name: "Bathroom Brand Website",
    blurb:
      "Website design for a Singapore bathtub and vanity brand, with its store built in Shopify. Showcases freestanding bathtubs and lets visitors book a site visit or shop the range.",
    url: "https://www.herabathroom.com/",
  },
  {
    slug: "hera-athena",
    name: "Modular Vanity Product Page",
    blurb:
      "Product page built in Shopify for a modular bathroom vanity system from a Singapore bathroom brand, where buyers choose the size, storage, top, mirror and finish.",
    url: "https://store.herabathroom.com/pages/athena",
  },
];

export const projects = ProjectsSchema.parse(data);
