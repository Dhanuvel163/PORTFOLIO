/*
  What the site tells search engines about itself, in the page's HTML (layout.tsx). Only what a visitor can see on
  the site: who it is, where else to find him, and his products, Nami and Inspistor. No ratings or reviews: a site may not rate
  its own work, and search engines treat self-given stars as spam.
*/
const SITE = 'https://www.dhanavel.com'

export const OG_IMAGE = { url: '/images/dhanavel.jpg', width: 739, height: 778, alt: 'Dhanavel R' }

const person = {
  '@type': 'Person',
  '@id': `${SITE}/#person`,
  name: 'Dhanavel R',
  url: SITE,
  image: `${SITE}${OG_IMAGE.url}`,
  jobTitle: 'Full Stack Developer',
  knowsAbout: ['React', 'Next.js', 'Node.js', 'React Native', 'Angular', 'Ruby on Rails', 'Python', 'AI agents', 'LLMs'],
  sameAs: [
    'https://github.com/Dhanuvel163',
    'https://www.linkedin.com/in/dhanavel-ramachandran-721802193/',
    'https://medium.com/@dhanuram99',
    'https://peerlist.io/dhanuram99',
    'https://x.com/dhanavel19',
    'https://www.instagram.com/dhanavel_____/',
  ],
}

const website = {
  '@type': 'WebSite',
  '@id': `${SITE}/#website`,
  name: 'Dhanavel R',
  url: SITE,
  publisher: { '@id': `${SITE}/#person` },
}

// Nami, as the Products section shows it. No price: the site does not give one.
const nami = {
  '@type': 'SoftwareApplication',
  name: 'Nami',
  url: 'https://nami.lt/',
  description:
    'An expense tracker made for India. Log a purchase by typing, by voice or from a photo of the receipt, or let the Android app read your bank texts. Budgets, bill splits and net worth sit in the same place.',
  applicationCategory: 'FinanceApplication',
  operatingSystem: 'Web, Android',
  image: `${SITE}/images/products/icons/nami.png`,
  screenshot: `${SITE}/images/products/nami_web.jpg`,
  sameAs: ['https://play.google.com/store/apps/details?id=com.dhanuram99.nami'],
  author: { '@id': `${SITE}/#person` },
}

// Inspistor, as the Products section shows it. No price either.
const inspistor = {
  '@type': 'SoftwareApplication',
  name: 'Inspistor',
  url: 'https://inspistor.nami.lt/',
  description:
    'A bookmark manager for everything you save. One click files a page under the project it belongs to, with a voice note on why. Then ask Inspi.Ai to find, sort or tidy your links; nothing changes until you press Apply.',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Web, Chrome, Android',
  image: `${SITE}/images/products/icons/inspistor.png`,
  screenshot: `${SITE}/images/products/inspistor_web.jpg`,
  sameAs: ['https://chromewebstore.google.com/detail/inspistor-ai-bookmark-man/ieiklfhipbampblcmopinjcoipgghgml'],
  author: { '@id': `${SITE}/#person` },
}

export const structuredData = { '@context': 'https://schema.org', '@graph': [person, website, nami, inspistor] }
