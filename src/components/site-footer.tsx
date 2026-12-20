const SITES = [
  { label: 'Portfolio', url: 'https://harshhaareddy.com' },
  { label: 'MCP Playground', url: 'https://mcp.harshhaareddy.com' },
  { label: 'CV', url: 'https://cv.harshhaareddy.com' },
  { label: 'Blog', url: 'https://blog.harshhaareddy.com' },
  { label: 'Links', url: 'https://links.harshhaareddy.com' }
]

export function SiteFooter() {
  return (
    <footer className="page max-sm:pb-24">
      <div className="type-body-md flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t py-5 text-on-surface-variant">
        <p>Built by Harshhaa Vardhan Reddy</p>
        <ul className="-mx-3 flex flex-wrap">
          {SITES.map(({ label, url }) => (
            <li key={url}>
              <a href={url} className="btn state btn-text">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
