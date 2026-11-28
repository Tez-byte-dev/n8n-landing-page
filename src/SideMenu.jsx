import { useEffect, useRef, useState } from 'react'

/* Side menu panel, shared by all three Automation Architect sites.
   `here` = links to sections on this page; the rest are the studio's
   other pages, so every page leads back to the services hub. */
const WA = 'https://wa.me/254717252826?text=' + encodeURIComponent('Hi, I would like a free audit.')
const SITES = [
  ['Services hub', 'https://automationarchitecthq.com/#services'],
  ['Kenya websites and systems', 'https://kenya.automationarchitecthq.com'],
  ['International packages', 'https://hire.automationarchitecthq.com'],
  ['Join the community', 'https://automationarchitecthq.com/#community-h'],
]

export default function SideMenu({ here = [] }) {
  const [open, setOpen] = useState(false)
  const panel = useRef(null)
  const btn = useRef(null)
  useEffect(() => {
    if (!open) return
    const first = panel.current?.querySelector('a,button')
    first?.focus()
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; btn.current?.focus() }
  }, [open])
  const close = () => setOpen(false)
  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="aa-side"
        onClick={() => setOpen(true)}
        className="fixed right-4 top-4 z-40 flex h-12 w-12 flex-col items-center justify-center gap-[5px] rounded-full border border-cx-border bg-cx-surface/90 backdrop-blur"
      >
        <span className="h-[2px] w-5 bg-cx-text" /><span className="h-[2px] w-5 bg-cx-text" /><span className="h-[2px] w-3.5 self-center bg-cx-accent" />
      </button>
      <div onClick={close} aria-hidden="true" className={`fixed inset-0 z-40 bg-black/50 transition-opacity ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <aside
        id="aa-side"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`fixed right-0 top-0 z-50 flex h-full w-[min(88vw,360px)] flex-col overflow-y-auto border-l border-cx-border bg-cx-bg p-6 transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}
        {...(open ? {} : { inert: '' })}
      >
        <div className="flex items-center justify-between">
          <span className="font-display text-[18px] font-extrabold [font-stretch:120%]">Automation Architect</span>
          <button type="button" onClick={close} aria-label="Close menu" className="h-10 w-10 rounded-full border border-cx-border text-[20px] leading-none text-cx-muted hover:text-cx-text">×</button>
        </div>
        {here.length > 0 && (
          <nav aria-label="On this page" className="mt-8">
            <h2 className="text-[13px] font-semibold text-cx-muted [font-stretch:100%] [letter-spacing:0]">On this page</h2>
            <ul className="mt-2">
              {here.map(([label, href]) => (
                <li key={href}><a href={href} onClick={close} className="block rounded-lg px-2 py-2.5 text-[17px] text-cx-text hover:bg-cx-surface">{label}</a></li>
              ))}
            </ul>
          </nav>
        )}
        <nav aria-label="Our pages" className="mt-6 border-t border-cx-border pt-6">
          <h2 className="text-[13px] font-semibold text-cx-muted [font-stretch:100%] [letter-spacing:0]">Our pages</h2>
          <ul className="mt-2">
            {SITES.map(([label, href]) => (
              <li key={href}><a href={href} onClick={close} className="block rounded-lg px-2 py-2.5 text-[17px] text-cx-text hover:bg-cx-surface">{label}</a></li>
            ))}
          </ul>
        </nav>
        <a href={WA} target="_blank" rel="noreferrer" className="cx-gradient mt-auto rounded-lg px-5 py-4 text-center text-[16px] font-bold">Get a free audit on WhatsApp</a>
      </aside>
    </>
  )
}
