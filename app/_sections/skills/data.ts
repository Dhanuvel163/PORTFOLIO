import type { StaticImageData } from 'next/image'
import { LAYERS } from '@/lib/stack'
import react from './logos/react.svg'
import nextjs from './logos/nextjs.svg'
import angular from './logos/angular.svg'
import vue from './logos/vue.svg'
import langchain from './logos/langchain.svg'
import gemini from './logos/gemini.svg'
import nodejs from './logos/nodejs.svg'
import rails from './logos/rails.svg'
import postgresql from './logos/postgresql.svg'
import mongodb from './logos/mongodb.svg'
import mysql from './logos/mysql.svg'
import aws from './logos/aws.svg'
import googleCloud from './logos/google-cloud.svg'
import firebase from './logos/firebase.svg'
import docker from './logos/docker.svg'

export type Layer = {
  name: (typeof LAYERS)[number]
  line: string
  tools: { name: string; logo: StaticImageData }[]
}

/*
  Each tool's own logo, in its version for a dark ground where it has one, since this section always sits on --night.
  From svgl.app, and Ruby on Rails from Simple Icons. React Native uses React's mark, as its own site does.
  MySQL's dolphin is in the brand's lighter blue (#4479A1), since its dark teal (#00546B) is lost on this ground.
  The logos are their owners' trademarks, shown only to name the tools.
*/

// Order matches the slabs, top to bottom.
export const layers: Layer[] = [
  {
    name: 'Interface',
    line: 'Web and mobile front ends that load fast and read clearly.',
    tools: [
      { name: 'React', logo: react },
      { name: 'Next.js', logo: nextjs },
      { name: 'React Native', logo: react },
      { name: 'Angular', logo: angular },
      { name: 'Vue', logo: vue },
    ],
  },
  {
    name: 'Intelligence',
    line: 'LLM features and agents inside real products, like CoverAI.',
    tools: [
      { name: 'LangChain', logo: langchain },
      { name: 'Gemini', logo: gemini },
    ],
  },
  {
    name: 'Services',
    line: 'APIs and back ends that the rest of the product leans on.',
    tools: [
      { name: 'Node.js', logo: nodejs },
      { name: 'Ruby on Rails', logo: rails },
    ],
  },
  {
    name: 'Data',
    line: 'Schemas and queries for document and relational stores.',
    tools: [
      { name: 'PostgreSQL', logo: postgresql },
      { name: 'MongoDB', logo: mongodb },
      { name: 'MySQL', logo: mysql },
    ],
  },
  {
    name: 'Infrastructure',
    line: 'Cloud services, containers and deploys.',
    tools: [
      { name: 'AWS', logo: aws },
      { name: 'Google Cloud', logo: googleCloud },
      { name: 'Firebase', logo: firebase },
      { name: 'Docker', logo: docker },
    ],
  },
]
