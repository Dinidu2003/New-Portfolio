import { pAt, pAtDepth, landingHoldDepth, S, FIRST_Z } from '../lib/path'

export const profile = {
  name: ['Dinidu', 'Galahitiyawa'],
  role: 'COMPUTER SCIENCE UNDERGRADUATE · SOFTWARE DEVELOPER',
  intro:
    'I enjoy turning ideas into working software, from developing full-stack applications to testing and refining them. Combining academic knowledge with hands-on freelance experience and a passion for solving problems.',
}

export const links = {
  email: 'diniduudesh2003@gmail.com',
  github: 'https://github.com/Dinidu2003',
  linkedin: 'https://www.linkedin.com/in/dinidu-galahitiyawa',
  resume: '/resume.pdf',
}

// "at" = how far down the page each section starts (0 = top, 1 = bottom).
// We'll fine-tune these as the sections get built.
export const sections = [
  { label: 'Projects', at: pAt(FIRST_Z + 7) },
  { label: 'Skills', at: pAt(-33 + S) },
  { label: 'Experience', at: pAtDepth(landingHoldDepth(0)) },
  { label: 'Contact', at: 1 },
]

// Paste your Web3Forms access key between the quotes
export const formKey = 'da5e85dc-ebc0-47d7-8740-a7c7ff9b6b0a'