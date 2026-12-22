import type { IconType } from 'react-icons'
import { SiReact, SiNextdotjs, SiAngular, SiVuedotjs, SiLangchain, SiGooglegemini, SiNodedotjs, SiRubyonrails, SiMongodb, SiPostgresql, SiMysql, SiGooglecloud, SiFirebase, SiDocker } from 'react-icons/si'
import { TbBrandReactNative } from 'react-icons/tb'
import { BiLogoAws } from 'react-icons/bi'
import { LAYERS } from '@/lib/stack'

export type Layer = {
  name: (typeof LAYERS)[number]
  line: string
  tools: { name: string; icon: IconType }[]
}

// Order matches the slabs, top to bottom.
export const layers: Layer[] = [
  {
    name: 'Interface',
    line: 'Web and mobile front ends that load fast and read clearly.',
    tools: [
      { name: 'React', icon: SiReact },
      { name: 'Next.js', icon: SiNextdotjs },
      { name: 'React Native', icon: TbBrandReactNative },
      { name: 'Angular', icon: SiAngular },
      { name: 'Vue', icon: SiVuedotjs },
    ],
  },
  {
    name: 'Intelligence',
    line: 'LLM features and agents inside real products, like CoverAI.',
    tools: [
      { name: 'LangChain', icon: SiLangchain },
      { name: 'Gemini', icon: SiGooglegemini },
    ],
  },
  {
    name: 'Services',
    line: 'APIs and back ends that the rest of the product leans on.',
    tools: [
      { name: 'Node.js', icon: SiNodedotjs },
      { name: 'Ruby on Rails', icon: SiRubyonrails },
    ],
  },
  {
    name: 'Data',
    line: 'Schemas and queries for document and relational stores.',
    tools: [
      { name: 'PostgreSQL', icon: SiPostgresql },
      { name: 'MongoDB', icon: SiMongodb },
      { name: 'MySQL', icon: SiMysql },
    ],
  },
  {
    name: 'Infrastructure',
    line: 'Cloud services, containers and deploys.',
    tools: [
      { name: 'AWS', icon: BiLogoAws },
      { name: 'Google Cloud', icon: SiGooglecloud },
      { name: 'Firebase', icon: SiFirebase },
      { name: 'Docker', icon: SiDocker },
    ],
  },
]
