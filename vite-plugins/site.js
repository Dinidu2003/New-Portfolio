// Build-time SEO for the single page: title, description, JSON-LD, the no-JavaScript summary,
// robots.txt and sitemap.xml. Everything is read from src/data, so nothing here can drift from the content.
//
// The site address comes from VITE_SITE_URL (see .env.example). index.html uses it as %VITE_SITE_URL%.
import { register } from 'node:module'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { loadEnv } from 'vite'

const PLACEHOLDER = 'https://YOUR-DOMAIN.example'

// The data files import each other without ".js"; Node needs it, so teach Node to add it
let hooked = false
function allowExtensionless() {
  if (hooked) return
  hooked = true
  const src = [
    'export async function resolve(s, c, next) {',
    '  try { return await next(s, c) } catch (e) {',
    "    if (s.startsWith('.') && !/\\.[a-z]+$/.test(s)) return next(s + '.js', c)",
    '    throw e',
    '  }',
    '}',
  ].join('\n')
  register('data:text/javascript,' + encodeURIComponent(src), import.meta.url)
}

async function loadData(root) {
  allowExtensionless()
  const get = (f) => import(pathToFileURL(path.join(root, 'src/data', f)).href + '?v=' + Date.now())
  const [profile, projects, skills, experience] = await Promise.all([
    get('profile.js'),
    get('projects.js'),
    get('skills.js'),
    get('experience.js'),
  ])
  return {
    profile: profile.profile,
    links: profile.links,
    projects: projects.projects,
    skillGroups: skills.skillGroups,
    timeline: experience.timeline,
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase())
// Links still holding the "YOUR-USERNAME" placeholder are left out of everything generated here
const real = (u) => !!u && !/YOUR[-_ ]/i.test(u)

export default function sitePlugin() {
  let site = PLACEHOLDER
  let root = process.cwd()
  let logger = console
  const notes = []

  return {
    name: 'site-seo',

    config(cfg, { mode, command }) {
      root = cfg.root ? path.resolve(cfg.root) : process.cwd()
      const env = loadEnv(mode, root, 'VITE_')
      let url = (env.VITE_SITE_URL || '').trim()
      if (!url) {
        if (command === 'build') notes.push('VITE_SITE_URL is not set: using ' + PLACEHOLDER + '. Set it in .env.production.')
        url = command === 'build' ? PLACEHOLDER : 'http://localhost:5173'
      } else if (/YOUR-DOMAIN/i.test(url) && command === 'build') {
        notes.push('VITE_SITE_URL is still the placeholder (' + url + '). Set your real domain in .env.production.')
      }
      site = url.replace(/\/+$/, '')
      process.env.VITE_SITE_URL = site // index.html reads it as %VITE_SITE_URL%
    },

    configResolved(cfg) {
      logger = cfg.logger
      notes.forEach((n) => logger.warn('\n[site-seo] ' + n + '\n'))
    },

    async transformIndexHtml(html) {
      const d = await loadData(root)
      const name = d.profile.name.join(' ')
      const role = titleCase(d.profile.role.split('·').pop().trim()) // "Software Developer"
      const description = d.profile.intro.split(/(?<=\.)\s/)[0] // the first sentence of the introduction

      const sameAs = [d.links.github, d.links.linkedin].filter(real)
      const person = { '@context': 'https://schema.org', '@type': 'Person', name, jobTitle: role, url: site + '/' }
      if (sameAs.length) person.sameAs = sameAs
      const jsonld = JSON.stringify(person).replace(/</g, '\\u003c')
      JSON.parse(jsonld) // throws if it is not valid

      // The summary for visitors without JavaScript
      const link = (l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`
      const projectItems = d.projects
        .filter((p) => !p.placeholder)
        .map(
          (p) =>
            `<li><strong>${esc(p.title)}</strong> (${esc(p.type)})` +
            (p.links?.length ? ': ' + p.links.map(link).join(', ') : '') +
            '</li>'
        )
        .join('')
      const skillItems = d.skillGroups
        .map((g) => `<li><strong>${esc(g.title)}:</strong> ${g.items.map(esc).join(', ')}</li>`)
        .join('')
      const expItems = d.timeline
        .map((t) => `<li>${esc(t.year)}, ${esc(t.kicker)}: <strong>${esc(t.title)}</strong>, ${esc(t.sub)}</li>`)
        .join('')
      const contact = [
        real(d.links.github) && link({ label: 'GitHub', url: d.links.github }),
        real(d.links.linkedin) && link({ label: 'LinkedIn', url: d.links.linkedin }),
        link({ label: 'Resume', url: d.links.resume }),
      ]
        .filter(Boolean)
        .map((a) => `<li>${a}</li>`)
        .join('')
      const noscript =
        `<main id="ns"><h1>${esc(name)}</h1><p>${esc(d.profile.role)}</p><p>${esc(d.profile.intro)}</p>` +
        `<h2>Projects</h2><ul>${projectItems}</ul><h2>Skills</h2><ul>${skillItems}</ul>` +
        `<h2>Experience and education</h2><ul>${expItems}</ul><h2>Links</h2><ul>${contact}</ul></main>`

      return html
        .replaceAll('{{TITLE}}', esc(`${name} | ${role}`))
        .replaceAll('{{DESCRIPTION}}', esc(description))
        .replaceAll('{{NAME}}', esc(name))
        .replaceAll('{{OG_ALT}}', esc(`${name}, ${role}: portfolio`))
        .replaceAll('{{JSONLD}}', jsonld)
        .replaceAll('{{NOSCRIPT}}', noscript)
    },

    // robots.txt and sitemap.xml are written into dist/ from the site address
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source:
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          `  <url><loc>${site}/</loc></url>\n</urlset>\n`,
      })
    },
  }
}
