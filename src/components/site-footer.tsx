const SITES = [
  { label: 'Portfolio', url: 'https://harshhaareddy.com' },
  { label: 'MCP Playground', url: 'https://mcp.harshhaareddy.com' },
  { label: 'CV', url: 'https://cv.harshhaareddy.com' },
  { label: 'Blog', url: 'https://blog.harshhaareddy.com' },
  { label: 'Links', url: 'https://links.harshhaareddy.com' }
]

export function SiteFooter() {
  return (
    <footer className="site-shell max-sm:pb-24">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border py-6 text-muted-foreground">
        <p>Built by Harshhaa Vardhan Reddy</p>
        <ul className="flex flex-wrap gap-x-5">
          {SITES.map(({ label, url }) => (
            <li key={url}>
              <a href={url} className="inline-flex min-h-11 items-center hover:text-foreground hover:underline">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
