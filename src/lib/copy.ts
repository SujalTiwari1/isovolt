// All fixed interface text.
export const copy = {
  siteName: "Isovolt",
  siteDescription: "Electrical insulators and busbar supports.",
  skipToContent: "Skip to content",
  homeLinkLabel: "Isovolt home",
  logoAlt: "Isovolt",
  mainNavLabel: "Main",
  footerNavLabel: "Footer",
  menu: "Menu",
  nav: {
    products: "Products",
    support: "Technical support",
    careers: "Careers",
    contact: "Contact",
    about: "About",
    privacy: "Privacy",
    quote: "Request a quote",
  },
  companyNameArabic: "مؤسسة شاهين البراري التجارية",
  home: {
    title: "Insulators and busbar supports for every panel you build",
    intro: "Find the part by name, code or size, check its dimensions, and ask for a price on the same page.",
    tableTitle: "Every size in one readable table",
    tableIntro: "Each product page lists its sizes as text, so buyers can search, copy and compare them on a phone.",
    tableShown: "Shown here:",
    supportTitle: "Not sure which part fits?",
    supportText:
      "Send your busbar size, voltage and spacing. Our team helps you engineer the right configuration, including custom components.",
    askEngineer: "Ask an engineer",
  },
  catalogue: {
    range: "Product range",
    pageDescription: "Electrical insulators, busbar supports, terminals and current collectors.",
    searchLabel: "Search the catalogue",
    searchPlaceholder: "Try hexagonal, finger or DM",
    filterLabel: "Category",
    all: "All",
    noMatches: "No products match your search. Tell us what you need and we will check it.",
    empty: "No products are published yet.",
    customTitle: "Need a custom part?",
    customBody: "Send your drawing and we will check it.",
  },
  product: {
    sizes: "Sizes",
    partNumber: "Part number",
    drawing: "Dimension drawing",
  },
  error: {
    title: "Something went wrong",
    body: "The page could not be loaded.",
    retry: "Try again",
  },
  notFound: {
    title: "Page not found",
    body: "The page you asked for does not exist.",
    products: "See all products",
    contact: "Contact us",
  },
} as const;

export const mainLinks = [
  { href: "/products", label: copy.nav.products },
  { href: "/#support", label: copy.nav.support },
  { href: "/careers", label: copy.nav.careers },
  { href: "/contact", label: copy.nav.contact },
] as const;

export const footerLinks = [
  { href: "/careers", label: copy.nav.careers },
  { href: "/about", label: copy.nav.about },
  { href: "/privacy", label: copy.nav.privacy },
] as const;

export const quoteHref = "/contact";
