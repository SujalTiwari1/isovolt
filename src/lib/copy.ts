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
