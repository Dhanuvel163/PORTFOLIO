import projects from '../_sections/projects/data.json'
import { EMAIL } from '@/lib/contact'

/*
  /llms.txt (llmstxt.org): the site in plain Markdown for language models, who the developer is, what he makes and
  where each piece of work lives. Built with the site from the same project list the pages use, so it never drifts.
*/
export const dynamic = 'force-static'

const SITE = 'https://www.dhanavel.com'

const PRODUCTS = [
  ['Nami', 'https://nami.lt/', 'Expense tracker made for India, on the web and Android: log by typing, voice or receipt photo, with budgets, bill splits and net worth.'],
  ['Inspistor', 'https://inspistor.nami.lt/', 'Bookmark manager for the web, Chrome and Android, with an AI assistant (Inspi.Ai) that finds, sorts and tidies saved links.'],
  ['CoverAI', 'https://coverai.dhanavel.com/', 'Writes a cover letter for each job description and answers application questions, on the web and as a Chrome extension.'],
]

const PROFILES = [
  ['GitHub', 'https://github.com/Dhanuvel163'],
  ['LinkedIn', 'https://www.linkedin.com/in/dhanavel-ramachandran-721802193/'],
  ['Medium', 'https://medium.com/@dhanuram99'],
  ['Peerlist', 'https://peerlist.io/dhanuram99'],
  ['X', 'https://x.com/dhanavel19'],
]

const list = (rows: string[][]) => rows.map(([name, url, note]) => `- [${name}](${url})${note ? `: ${note}` : ''}`).join('\n')

const body = `# Dhanavel R

> Full stack developer. Designs and builds web, mobile and AI products, from the database up, with React, Next.js, Node.js, React Native, Angular, Ruby on Rails, Python and Go. Open to freelance projects and collaborations.

## Site

- [Home](${SITE}/): about, skills by layer (interface, intelligence, services, data, infrastructure), selected work, products and contact
- [All projects](${SITE}/projects): every client project, with what it is, its stack and a link

## Products

Built and run solo.

${list(PRODUCTS)}

## Client work

${list(projects.map((p) => [p.title, p.actions[0].link, `${p.summary} Built with ${p.skills.join(', ')}.`]))}

## Elsewhere

${list(PROFILES)}

## Contact

[${EMAIL}](mailto:${EMAIL}), for freelance work, a collaboration or a question about something built.
`

export function GET() {
  return new Response(body, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
